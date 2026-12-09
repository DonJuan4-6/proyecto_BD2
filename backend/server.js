require("dotenv").config();
const express = require("express");
const cors = require("cors");
const conexion = require("./db") // importar la conexion
const Resena = require("./mongo"); // Modelo MongoDB creado en mongo.js
const app = express();
const { subirImagenCloudinary } = require("./cloudinary");
const e = require("express");

// Middlewares globales
app.use(cors()); // Permite recibir peticiones desde el frontend
//Aplicamos el limite a 10MB para el envio de imagenes en Base64 hacia cloudinary
app.use(express.json({limit: "10mb"})); // Habilitar la lectra de datos en formato JSON

// Verificar al iniciar que la tabla 'productos' tenga la columna imagen_url
conexion.query("SHOW COLUMNS FROM productos LIKE 'imagen_url'",
    (err, resultados) => {
        if (err) {
            console.error("Error al verificar la columna 'imagen_url':", err.code, err.message);
            return;
        }
        if (!Array.isArray(resultados) || resultados.length > 0) {
            console.log("Columna 'imagen_url' verificada en la tabla 'productos'");
            return;
        }
        conexion.query(
            "ALTER TABLE productos ADD COLUMN imagen_url VARCHAR(500) DEFAULT NULL",
            (errAlter) => {
                if (errAlter) {
                    console.error("Error al agregar la columna 'imagen_url':", errAlter.code, errAlter.message);
                    return;
                }
                console.log("Columna 'imagen_url' agregada a la tabla 'productos'");
            }
        );
    }
);


// Ruta de prueba
app.get("/", (req, res) => {
    res.send("Servidor funcionando correctamente")
});

// Diagnóstico: estado de la conexión con la base de datos
app.get("/health", (req, res) => {
    conexion.query("SELECT 1 AS ok", (error) => {
        if (error) {
            console.error("Error al verificar la conexión con MySQL:", error.code, error.message);
            return res.status(503).json({
                db: "error",
                code: error.code,
                mensaje: "No se pudo conectar con MySQL. Inicia el servicio o revisa las variables DB_* en backend/.env."
            });
        }
        res.json({ db: "ok" });
    });
});

// 1. Obtener todos los productos (READ)
app.get("/productos", (req, res) => {
    const sql = "SELECT * FROM productos";

    conexion.query(sql, (error, resultados) => {
        if (error){
            console.error("Error al consultar: ", error);
            const conexionNoDisponible = [
                "ECONNREFUSED",
                "ETIMEDOUT",
                "PROTOCOL_CONNECTION_LOST"
            ].includes(error.code);
            return res.status(conexionNoDisponible ? 503 : 500).json({
                code: error.code,
                mensaje: conexionNoDisponible
                    ? "No se pudo conectar con MySQL. Inicia el servicio o revisa las variables DB_* en backend/.env."
                    : "Error al consultar los productos"
            });
        }
        // Retornamos el array de producto como JSON al cliente
        res.json(resultados)
    });
});

// 2. Crear un producto (CREATE)
app.post("/productos", async (req, res) => {
    try{
    const { nombre, precio, stock, imagenBase64, imagen_url} = req.body;
    let urlImagenFinal = imagen_url || null;

    // si el usuario seleccionó un archivo de imagen, la subimos a cloudinary
    if (imagenBase64){
        urlImagenFinal = await subirImagenCloudinary(imagenBase64);
    }

    // consulta parametrizada con '?' para prevenir inyeccion SQL
    const sql = "INSERT INTO productos (nombre, precio, stock, imagen_url) VALUES (?, ?, ?, ?)";
    const valores = [nombre, precio, stock, urlImagenFinal];

    conexion.query(sql, valores, (error, resultado) => {
        if (error){
            console.error("Error al insertar: ", error);
            return res.status(500).json({mensaje: 
                "Error al crear el producto"
            });
        }

        res.status(201).json({
            mensaje: "Producto creado correctamente",
            id: resultado.insertId,
        });
    });
   } catch (error){
        console.error("Error al subir imagen o crear producto", error.message);
        res.status(500).json({
            mensaje: error.message || "Error al subir la imagen a Cloudinary"
        });
   }
});


// 3. Actualizar un producto existente (UPDATE)

app.put("/productos/:id", async (req, res) => {
    try{
    const id = req.params.id;
    const { nombre, precio, stock, imagenBase64, imagen_url } = req.body;
    let urlImagenFinal = imagen_url || null;
    // si el usuario escogio una nueva imagen al editar, la subimos a Cloudinary y reemplazamos el enlace 
    if (imagenBase64){
        urlImagenFinal = await subirImagenCloudinary(imagenBase64)
    }
    

    // 3. Actualizar un producto existente (UPDATE)
    const sql = "UPDATE productos SET nombre = ?, precio = ?, stock = ?, imagen_url = COALESCE(?, imagen_url) WHERE id = ?";
    const valores = [nombre, precio, stock, urlImagenFinal, id];

    conexion.query(sql, valores, (error, resultados) => {
        if (error){
            console.error("Error al actualizar producto: ", error);
            return res.status(500).json({mensaje: "Error al actualizar el producto" });
        }
        res.json({
            mensaje: "Producto actualizado correctamente",
            imagen_url: urlImagenFinal,
        });
    });
  } catch (error){
    console.error("Error al actualizar producto o imagen", error.message);
    res.status(500).json({
        mensaje: error.message || "Error al actualizar la imagen en Cloudinary"
    });
  }
});


// 4. Eliminar un producto (DELETE)

app.delete("/productos/:id", (req, res) => {
    const id = req.params.id;

    const sql = "DELETE FROM productos WHERE id = ?";

    conexion.query(sql, [id], (error, resultado) => {
        if (error){
            console.error("Error al eliminar producto: ", error);
            return res.status(500).json({mensaje: "Error al eliminar el producto" });
        }
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: "No se encontró el producto" });
        }

        res.json({ mensaje: "Producto eliminado correctamente" });
    });
});




// API del formulario de contacto (CRUD: GET, POST, PUT y DELETE)
app.get("/contactos", (req, res) => {
    const sql = `SELECT id, nombre, correo, asunto, mensaje,
                        DATE_FORMAT(fecha_actualizacion, '%d/%m/%Y %H:%i:%s.%f') AS fecha_actualizacion
                 FROM contactos ORDER BY id DESC`;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            console.error("Error al consultar contactos:", error);
            return res.status(500).json({ mensaje: "Error al consultar los contactos" });
        }

        res.json(resultados);
    });
});

// 4. Obtener un mensaje de contacto por ID (GET)
app.get("/contactos/:id", (req, res) => {
    conexion.query(
        `SELECT id, nombre, correo, asunto, mensaje,
                DATE_FORMAT(fecha_actualizacion, '%d/%m/%Y %H:%i:%s.%f') AS fecha_actualizacion
         FROM contactos WHERE id = ?`,
        [req.params.id],
        (error, resultados) => {
            if (error) {
                console.error("Error al consultar el contacto:", error);
                return res.status(500).json({ mensaje: "Error al consultar el contacto" });
            }
            if (resultados.length === 0) {
                return res.status(404).json({ mensaje: "Contacto no encontrado" });
            }

            res.json(resultados[0]);
        }
    );
});

// 5. Subir un mensaje de contacto (POST)
app.post("/contactos", (req, res) => {
    const { nombre, correo, asunto, mensaje } = req.body;
    const sql = "INSERT INTO contactos (nombre, correo, asunto, mensaje) VALUES (?, ?, ?, ?)";

    conexion.query(sql, [nombre, correo, asunto, mensaje], (error, resultado) => {
        if (error) {
            console.error("Error al crear contacto:", error);
            return res.status(500).json({ mensaje: "Error al crear el contacto" });
        }

        res.status(201).json({
            mensaje: "Contacto creado correctamente",
            id: resultado.insertId
        });
    });
});

// 6. Actualizar un mensaje de contacto (PUT)
app.put("/contactos/:id", (req, res) => {
    const { nombre, correo, asunto, mensaje } = req.body;
    const sql = `UPDATE contactos
                 SET nombre = ?, correo = ?, asunto = ?, mensaje = ?,
                     fecha_actualizacion = CURRENT_TIMESTAMP(3)
                 WHERE id = ?`;

    conexion.query(sql, [nombre, correo, asunto, mensaje, req.params.id], (error) => {
        if (error) {
            console.error("Error al actualizar contacto:", error);
            return res.status(500).json({ mensaje: "Error al actualizar el contacto" });
        }

        res.json({ mensaje: "Contacto actualizado correctamente" });
    });
});

// 7.Eliminar un mensaje de contacto (DELETE)
app.delete("/contactos/:id", (req, res) => {
    conexion.query("DELETE FROM contactos WHERE id = ?", [req.params.id], (error) => {
        if (error) {
            console.error("Error al eliminar contacto:", error);
            return res.status(500).json({ mensaje: "Error al eliminar el contacto" });
        }

        res.json({ mensaje: "Contacto eliminado correctamente" });
    });
});


// =====================================================
// RUTAS DE RESEÑAS DE PRODUCTOS (MONGODB - NoSQL)
// =====================================================

// 8.Obtener todas las reseñas (READ)
app.get("/resenas", async (req, res) => {
    try {
        const reseñas = await Resena.find().sort({ fecha: -1});
        res.json(reseñas);
    } catch (error) {
        console.error("Error al obtener reseñas:", error);
        res.status(500).json({ mensaje: "Error al obtener reseñas" });
    }
});

// 9. crear una reseña (CREATE)
app.post("/resenas", async (req, res) => {
    try {
        const {producto, cliente, calificacion, comentario, etiquetas, detalles} = req.body;
        const calificacionNumero = Number(calificacion);
        if (!producto || !cliente || !Number.isInteger(calificacionNumero) ||
            calificacionNumero < 1 || calificacionNumero > 5 || !comentario) {
            return res
                .status(400)
                .json({ mensaje: "Producto, cliente, calificacion y comentario son obligatorios" });
        }
        const etiquetasNormalizadas = Array.isArray(etiquetas)
            ? etiquetas
            : typeof etiquetas === "string"
                ? etiquetas.split(",").map((etiqueta) => etiqueta.trim()).filter(Boolean)
                : [];

        const nuevaResena = new Resena({
            productoId: producto,
            cliente,
            calificacion: calificacionNumero,
            comentario,
            etiquetas: etiquetasNormalizadas,
            detalles: {
                pros: detalles?.pros || "",
                contras: detalles?.contras || ""
            }
        });
        const resenaGuardada = await nuevaResena.save();
        res.status(201).json({
            mensaje: "Reseña registrada correctamente",
            id: resenaGuardada._id,
            documento: resenaGuardada,
        });
    } catch (error) {
        console.error("Error al crear reseña:", error);
        res.status(500).json({ mensaje: "Error al guardar reseña" });
    }
});

// 10. Actualizar una reseña existente por su_id (UPDATE)
app.put("/resenas/:id", async (req, res) => {
    try {
        const id = req.params.id;
        const { producto, cliente, calificacion, comentario, etiquetas, detalles } = req.body;
        const calificacionNumero = Number(calificacion);
        const etiquetasNormalizadas = Array.isArray(etiquetas)
            ? etiquetas
            : typeof etiquetas === "string"
                ? etiquetas.split(",").map((etiqueta) => etiqueta.trim()).filter(Boolean)
                : [];
        const reseñaActualizada = await Resena.findByIdAndUpdate(
            id,
            {
                productoId: producto,
                cliente,
                calificacion: calificacionNumero,
                comentario,
                etiquetas: etiquetasNormalizadas,
                detalles: {
                    pros: detalles?.pros || "",
                    contras: detalles?.contras || ""
                }
            },
            { new: true, runValidators: true }
        );
        if (!reseñaActualizada) {
            return res.status(404).json({ mensaje: "Reseña no encontrada" });
        }
        res.json({
            mensaje: "Reseña actualizada correctamente",
            documento: reseñaActualizada,
        });
    } catch (error) {
        console.error("Error al actualizar reseña:", error);
        res.status(500).json({ mensaje: "Error al actualizar reseña" });
    }
});

// 11. Eliminar una reseña por su _id (DELETE)
app.delete("/resenas/:id", async (req, res) => {
    try {
        const id = req.params.id;
        const reseñaEliminada = await Resena.findByIdAndDelete(id);

        if (!reseñaEliminada) {
            return res.status(404).json({ mensaje: "Reseña no encontrada" });
        }
        res.json({ mensaje: "Reseña eliminada correctamente"});
        
    } catch (error) {
        console.error("Error al eliminar reseña:", error);
        res.status(500).json({ mensaje: "Error al eliminar reseña" });
    }
});

// Iniciar servidor en el puerto 3000
const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>{
    console.log(`Servidor ejecutandose en http://localhost:${PORT}`);
});