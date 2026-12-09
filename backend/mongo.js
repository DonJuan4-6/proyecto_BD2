require("dotenv").config();
const mongoose = require("mongoose");

// 1. Configuracion de la conexion a MongoDB(Local en compass)
// en desarrollo local (Mongo Compass) usa 127.0.0.1:27017
// en produccion (Mongo Atlas / Render) toma la variable MONGODB_URI del .env

const MONGO_URI =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    "mongodb://127.0.0.1:27017/tienda_nosql";

mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 10000 }).then(() => {
        const modo = (process.env.MONGODB_URI || process.env.MONGO_URI)
            ? "MongoDB Atlas"
            : "MongoDB Local";
        console.log(`Conexión exitosa con la BD de NoSQL ${modo}`);
    }).catch((error) => {
        console.error("Error al conectar con la base de datos:", error.message);
    });

// 2. Definir el esquema y modelo NoSQL (Coleccion: "Resenas")
const resenaSchema = new mongoose.Schema({
    productoId: {
        type: String,
        required: true, 
        trim: true,
    },

    cliente: { 
        type: String,
        required: true, 
        trim: true
    },

    calificacion: { 
        type: Number, 
        required: true, 
        min: 1, 
        max: 5 
    },

    comentario: { 
        type: String, 
        required: true ,
        trim: true,
    },

    etiquetas: {
        type: [String], 
        default: []
    },

    detalles: {
        pros: {type: String, default: "", trim: true} ,
        contras: {type: String, default: "", trim: true}
    },

    fecha: {
        type: Date, 
        default: Date.now 
    }
});

// Creamos el modelo "Resena" que apuntará a la colección 

const Resena = mongoose.model("Resena", resenaSchema, "resena");
module.exports = Resena;