const API_URL =
    window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1" ||
        window.location.protocol === "file:"
        ? "http://localhost:3000"
        : "https://proyecto-bd-7e83.onrender.com";

// ELEMENTOS DEL DOM
const listaCatalogo = document.getElementById("listaCatalogo");
const listaProductos = document.getElementById("listaProductos");
const formulario = document.getElementById("formularioProducto");
const productoId = document.getElementById("productoId");
const imagenUrlActualInput = document.getElementById("imagenUrlActual");
const nombreInput = document.getElementById("nombre");
const precioInput = document.getElementById("precio");
const stockInput = document.getElementById("stock");
const imagenArchivoInput = document.getElementById("imagenArchivo");
const contenedorVistaPrevia = document.getElementById("contenedorVistaPrevia");
const vistaPreviaImagen = document.getElementById("vistaPreviaImagen");
const textoVistaPrevia = document.getElementById("textoVistaPrevia");
const btnGuardar = document.getElementById("btnGuardar");
const btnCancelar = document.getElementById("btnCancelar");
const tituloFormulario = document.getElementById("tituloFormulario");

// ELEMENTOS DEL DOM CONTACTO
const listaContactos = document.getElementById("listaContactos");
const formularioContacto = document.getElementById("formularioContacto");
const contactoId = document.getElementById("contactoId");
const contactoNombreInput = document.getElementById("contactoNombre");
const correoInput = document.getElementById("correo");
const asuntoInput = document.getElementById("asunto");
const mensajeInput = document.getElementById("mensaje");
const btnGuardarContacto = document.getElementById("btnGuardarContacto");
const btnCancelarContacto = document.getElementById("btnCancelarContacto");
const tituloFormularioContacto = document.getElementById("tituloFormularioContacto");
const estadoContactos = document.getElementById("estadoContactos");

// imagen SVG (vectorial) por defecto cuando un producto aún no tiene imagen subida a Cloudinary
const IMAGEN_POR_DEFECTO =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 280">
        <defs>
            <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#0f172a"/>
                <stop offset="100%" stop-color="#2b61de"/>
            </linearGradient>
        </defs>

        <rect width="400" height="280" fill="url(#bg)"/>
        <rect x="135" y="70" width="130" height="90" rx="10" fill="none" stroke="#60a5fa" stroke-width="4"/>
        <line x1="175" y1="180" x2="255" y2="180" fill="none" stroke="#60a5fa" stroke-width="4" stroke-linecap="round"/>
        <line x1="200" y1="160" x2="200" y2="180" fill="none" stroke="#60a5fa" stroke-width="4"/>
        <text x="200" y="220" font-family="Arial, sans-serif" font-size="15" fill="#8fcbff" text-anchor="middle">
            MiTienda Tech - Sin Imagen
        </text>
        </svg>
    `);

let productosMemoria = [];

function convertirArchivoABase64(archivo) {
    return new Promise((resolve, reject) => {
        const lector = new FileReader();
        lector.onload = () => resolve(lector.result);
        lector.onerror = (error) => reject(error);
        lector.readAsDataURL(archivo);
    });
}

if (imagenArchivoInput) {
    imagenArchivoInput.addEventListener("change", async (event) => {
        const archivo = event.target.files[0];
        if (!archivo) return;

        vistaPreviaImagen.src = await convertirArchivoABase64(archivo);
        textoVistaPrevia.textContent = "Imagen seleccionada";
        contenedorVistaPrevia.style.display = "flex";
    });
}

// 1. Funcion para consultar los productos y mostrarlos en el DOM (READ)
async function cargarProductos() {
    if (!listaCatalogo && !listaProductos) return;

    try {
        const respuesta = await fetch(`${API_URL}/productos`);
        if (!respuesta.ok) {
            const errorApi = await respuesta.json();
            throw new Error(errorApi.mensaje || `La consulta de productos falló (${respuesta.status})`);
        }

        const productos = await respuesta.json();
        productosMemoria = Array.isArray(productos) ? productos : [];
        if (listaCatalogo) listaCatalogo.innerHTML = "";
        if (listaProductos) listaProductos.innerHTML = "";

        if (productosMemoria.length === 0) {
            if (listaCatalogo) listaCatalogo.textContent = "Pronto encontrarás aquí nuestros productos.";
            if (listaProductos) listaProductos.textContent = "No hay productos registrados.";
            return;
        }

        productosMemoria.forEach((producto) => {
            const elemento = document.createElement("div");
            elemento.classList.add("producto");

            const urlFoto = producto.imagen_url ? producto.imagen_url : IMAGEN_POR_DEFECTO;

            elemento.innerHTML = `
                <div class="producto-imagen-box">
                    <img src="${urlFoto}" alt="${producto.nombre}" class="producto-img" />
                </div>
                <div class="producto-cuerpo">
                    <div>
                        <h3>${producto.nombre}</h3>
                        <p class="producto-precio">Precio: $${producto.precio}</p>
                        <p>Stock: ${producto.stock} unidades</p>
                    </div>
                    <div class="acciones">
                        <button type="button" class="btn-editar" onclick="cargarEnFormulario(${producto.id})">Editar</button>
                        <button type="button" class="btn-eliminar" onclick="eliminarProducto(${producto.id})">Eliminar</button>
                    </div>
                </div>
`;
            if (listaCatalogo) {
                const tarjetaCatalogo = elemento.cloneNode(true);
                tarjetaCatalogo.querySelector(".acciones")?.remove();
                listaCatalogo.appendChild(tarjetaCatalogo);
            }
            if (listaProductos) listaProductos.appendChild(elemento);
        });
    } catch (error) {
        console.error("Error al cargar productos:", error);
        const mensaje = "No se pudo cargar el catálogo. Inténtalo de nuevo más tarde.";
        if (listaCatalogo) listaCatalogo.textContent = mensaje;
        if (listaProductos) listaProductos.textContent = mensaje;
    }
}

function cargarEnFormulario(id) {
    const producto = productosMemoria.find((item) => item.id === id);
    if (!producto) return;

    productoId.value = producto.id;
    nombreInput.value = producto.nombre;
    precioInput.value = producto.precio;
    stockInput.value = producto.stock;
    imagenUrlActualInput.value = producto.imagen_url || "";
    imagenArchivoInput.value = "";

    if (producto.imagen_url) {
        vistaPreviaImagen.src = producto.imagen_url;
        textoVistaPrevia.textContent = "Imagen actual. Selecciona otra para reemplazarla.";
        contenedorVistaPrevia.style.display = "flex";
    } else {
        contenedorVistaPrevia.style.display = "none";
    }

    tituloFormulario.textContent = "Editar producto";
    btnGuardar.textContent = "Actualizar producto";
    btnCancelar.hidden = false;
    document.getElementById("gestion-productos").scrollIntoView({ behavior: "smooth" });
    nombreInput.focus();
}

function cancelarEdicion() {
    if (!formulario) return;

    formulario.reset();
    productoId.value = "";
    imagenUrlActualInput.value = "";
    contenedorVistaPrevia.style.display = "none";
    tituloFormulario.textContent = "Registrar producto";
    btnGuardar.textContent = "Guardar producto";
    btnCancelar.hidden = true;
}

if (btnCancelar) btnCancelar.addEventListener("click", cancelarEdicion);

if (formulario) {
    formulario.addEventListener("submit", async (event) => {
        event.preventDefault();

        const id = productoId.value;
        const archivoSeleccionado = imagenArchivoInput.files[0];
        const textoOriginal = btnGuardar.textContent;

        try {
            btnGuardar.disabled = true;
            btnGuardar.textContent = archivoSeleccionado ? "Subiendo imagen..." : "Guardando...";

            const imagenBase64 = archivoSeleccionado
                ? await convertirArchivoABase64(archivoSeleccionado)
                : null;

            const respuesta = await fetch(
                id ? `${API_URL}/productos/${id}` : `${API_URL}/productos`,
                {
                    method: id ? "PUT" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        nombre: nombreInput.value,
                        precio: precioInput.value,
                        stock: stockInput.value,
                        imagen_url: imagenUrlActualInput.value || null,
                        imagenBase64
                    })
                }
            );

            const resultado = await respuesta.json();
            if (!respuesta.ok) {
                throw new Error(resultado.mensaje || "No se pudo guardar el producto.");
            }

            cancelarEdicion();
            await cargarProductos();
        } catch (error) {
            console.error("Error al guardar el producto:", error);
            alert(`No se pudo guardar el producto: ${error.message}`);
        } finally {
            btnGuardar.disabled = false;
            btnGuardar.textContent = textoOriginal;
        }
    });
}

async function eliminarProducto(id) {
    if (!confirm("¿Deseas eliminar este producto del catálogo?")) return;

    try {
        const respuesta = await fetch(`${API_URL}/productos/${id}`, { method: "DELETE" });
        const resultado = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || "No se pudo eliminar el producto.");
        }

        if (productoId.value === String(id)) cancelarEdicion();
        await cargarProductos();
    } catch (error) {
        console.error("Error al eliminar producto:", error);
        alert(`No se pudo eliminar el producto: ${error.message}`);
    }
}

const listaMensajes = document.getElementById("listaMensajes");
const btnRecargarMensajes = document.getElementById("btnRecargarMensajes");



// CARGA Y RENDERIZADO DE CONTACTOS
async function cargarContactos() {
    if (!listaContactos) return false;

    if (estadoContactos) {
        estadoContactos.textContent = "Cargando contactos...";
    }

    try {
        const respuesta = await fetch(`${API_URL}/contactos`);
        if (!respuesta.ok) {
            const resultado = await respuesta.json();
            throw new Error(resultado.mensaje || `La consulta falló (${respuesta.status})`);
        }

        const contactos = await respuesta.json();
        listaContactos.innerHTML = "";

        if (contactos.length === 0) {
            if (estadoContactos) {
                estadoContactos.textContent = "Todavía no hay contactos registrados.";
            }
            return true;
        }

        if (estadoContactos) {
            estadoContactos.textContent = "";
        }

        contactos.forEach((contacto) => {
            const elemento = document.createElement("div");
            elemento.classList.add("contacto");

            const detalles = document.createElement("div");
            const nombreElemento = document.createElement("h3");
            nombreElemento.textContent = contacto.nombre;

            const correoElemento = document.createElement("p");
            correoElemento.classList.add("contacto-correo");
            correoElemento.textContent = `Correo: ${contacto.correo}`;

            const asuntoElemento = document.createElement("p");
            asuntoElemento.textContent = `Asunto: ${contacto.asunto}`;

            const mensajeElemento = document.createElement("p");
            mensajeElemento.classList.add("contacto-mensaje");
            mensajeElemento.textContent = `Mensaje: ${contacto.mensaje}`;

            const fechaElemento = document.createElement("p");
            fechaElemento.classList.add("contacto-fecha");
            fechaElemento.textContent = `Fecha y hora de envío o última edición: ${contacto.fecha_actualizacion}`;

            const acciones = document.createElement("div");
            acciones.classList.add("acciones");

            const btnEditar = document.createElement("button");
            btnEditar.type = "button";
            btnEditar.classList.add("btn-editar");
            btnEditar.textContent = "Editar";
            btnEditar.addEventListener("click", () => {
                cargarContactoEnFormulario(contacto);
            });

            const btnEliminar = document.createElement("button");
            btnEliminar.type = "button";
            btnEliminar.classList.add("btn-eliminar");
            btnEliminar.textContent = "Eliminar";
            btnEliminar.addEventListener("click", () => eliminarContacto(contacto.id));

            detalles.append(nombreElemento, correoElemento, asuntoElemento, mensajeElemento, fechaElemento);
            acciones.append(btnEditar, btnEliminar);
            elemento.append(detalles, acciones);
            listaContactos.appendChild(elemento);
        });
        return true;
    } catch (error) {
        console.error("Error al cargar contactos:", error);
        if (estadoContactos) {
            estadoContactos.textContent = `No se pudieron cargar los contactos: ${error.message}`;
        }
        return false;
    }
}

function cargarContactoEnFormulario(contacto) {
    contactoId.value = contacto.id;
    contactoNombreInput.value = contacto.nombre;
    correoInput.value = contacto.correo;
    asuntoInput.value = contacto.asunto;
    mensajeInput.value = contacto.mensaje;

    tituloFormularioContacto.textContent = "Editar contacto";
    btnGuardarContacto.textContent = "Actualizar contacto";
    btnCancelarContacto.hidden = false;
    contactoNombreInput.focus();
}

function cancelarEdicionContacto() {
    formularioContacto.reset();
    contactoId.value = "";
    tituloFormularioContacto.textContent = "Contacto";
    btnGuardarContacto.textContent = "Guardar contacto";
    btnCancelarContacto.hidden = true;
}

async function guardarContacto(event) {
    event.preventDefault();

    const editando = contactoId.value !== "";
    const url = editando
        ? `${API_URL}/contactos/${encodeURIComponent(contactoId.value)}`
        : `${API_URL}/contactos`;
    const contacto = {
        nombre: contactoNombreInput.value.trim(),
        correo: correoInput.value.trim(),
        asunto: asuntoInput.value.trim(),
        mensaje: mensajeInput.value.trim()
    };

    btnGuardarContacto.disabled = true;
    try {
        const respuesta = await fetch(url, {
            method: editando ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(contacto)
        });
        const resultado = await respuesta.json();
        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || `La operación falló (${respuesta.status})`);
        }

        const listaActualizada = await cargarContactos();
        cancelarEdicionContacto();
        if (listaActualizada && estadoContactos) {
            estadoContactos.textContent = resultado.mensaje;
        }
    } catch (error) {
        console.error("Error al guardar contacto:", error);
        if (estadoContactos) {
            estadoContactos.textContent = `No se pudo guardar el contacto: ${error.message}`;
        }
    } finally {
        btnGuardarContacto.disabled = false;
    }
}

async function eliminarContacto(id) {
    if (!window.confirm("¿Seguro que deseas eliminar este contacto?")) {
        return;
    }

    try {
        const respuesta = await fetch(`${API_URL}/contactos/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });
        const resultado = await respuesta.json();
        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || `La eliminación falló (${respuesta.status})`);
        }

        if (contactoId.value === String(id)) {
            cancelarEdicionContacto();
        }
        const listaActualizada = await cargarContactos();
        if (listaActualizada && estadoContactos) {
            estadoContactos.textContent = resultado.mensaje;
        }
    } catch (error) {
        console.error("Error al eliminar contacto:", error);
        if (estadoContactos) {
            estadoContactos.textContent = `No se pudo eliminar el contacto: ${error.message}`;
        }
    }
}

if (formularioContacto) {
    formularioContacto.addEventListener("submit", guardarContacto);
}

if (btnCancelarContacto) {
    btnCancelarContacto.addEventListener("click", cancelarEdicionContacto);
    btnCancelarContacto.hidden = true;
}


// MODULO DE RESEÑAS DE PRODUCTOS (CRUD)
const listaResenas = document.getElementById("resenasContainer");
const formularioResena = document.getElementById("formularioResena");
const resenaInput = document.getElementById("resenaId");
const resenaProductoInput = document.getElementById("resenaProducto");
const resenaClienteInput = document.getElementById("resenaCliente");
const resenaCalificacionInput = document.getElementById("resenaCalificacion");
const resenaEtiquetasInput = document.getElementById("resenaEtiquetas");
const resenaProsInput = document.getElementById("resenasPros");
const resenaContrasInput = document.getElementById("resenasContras");
const resenaComentarioInput = document.getElementById("resenaComentario");
const btnGuardarResena = document.getElementById("btnGuardarResena");
const btnCancelarResena = document.getElementById("btnCancelarResena");
const tituloFormularioResena = document.getElementById("tituloFormularioResena");

let  resenasMemoria = [];

// 8. Consultar las reseñas y mostrarlas en el DOM (READ - GET /resenas)
async function cargarResenas() {
    if (!listaResenas) return;

    try{
        listaResenas.innerHTML = "<p style='color: #64748b;'>Cargando reseñas...</p>";

        const respuesta = await fetch(`${API_URL}/resenas`);
        const resenas = await respuesta.json().catch(() => null);

        if (!respuesta.ok) {
            const mensaje = resenas && resenas.mensaje
                ? resenas.mensaje
                : `La consulta falló (${respuesta.status})`;
            throw new Error(mensaje);
        }

        if (!Array.isArray(resenas)) {
            throw new Error("El servidor devolvió una respuesta inválida");
        }

        resenasMemoria = resenas;
        listaResenas.innerHTML = "";

        if (resenasMemoria.length === 0) {
            listaResenas.innerHTML =
                "<p style='color: #64748b;'>No hay reseñas registradas todavía.</p>";
            return;
        }

        resenasMemoria.forEach((resena) => {
            const estrellasLlenas = "★".repeat(Number(resena.calificacion));
            const estrellasVacias = "☆".repeat(5 - (Number(resena.calificacion) || 5));
            const producto = resena.productoId || resena.producto || "Producto";

            const fechaFormateada = resena.fecha
                ? new Date(resena.fecha).toLocaleString("es-ES", {
                    dateStyle: "short",
                    timeStyle: "short",
                })
                : "Reciente";

            const etiquetasHTML =
                Array.isArray(resena.etiquetas) && resena.etiquetas.length > 0
                ? `<div class="resena-etiquetas">
                        ${resena.etiquetas.map((tag) => `<span class="etiqueta-mongo">#${tag}</span>`).join("")}
                    </div>`
                : "";

            const pros = resena.detalles?.pros || "";
            const contras = resena.detalles?.contras || "";
            const detallesHTML =
                (pros || contras)
                 ? `<div class="resena-detalles">
                        ${pros ? `<div class="detalle-item detalle-pros"><strong>Pros:</strong> ${pros}</div>` : ""}
                        ${contras ? `<div class="detalle-item detalle-contras"><strong>Contras:</strong> ${contras}</div>` : ""}
                    </div>`
                 : "";

            const tarjeta = document.createElement("div");
            tarjeta.classList.add("resena");
            tarjeta.innerHTML = `
                <div class="resena-encabezado">
                    <div>
                        <div class="resena-producto">${producto}</div>
                        <div class="resena-cliente">Por: <strong>${resena.cliente}</strong></div>
                    </div>
                    <div class="resena-estrellas" title="Calificación${resena.calificacion} de 5">
                        ${estrellasLlenas}${estrellasVacias}
                    </div>
                </div>

                <div class="resena-comentario">${resena.comentario}</div>

                ${detallesHTML}
                ${etiquetasHTML}
                <div class="resena-footer">
                    <span class="resena-fecha">Fecha: ${fechaFormateada}</span>
                    <div class="acciones">
                        <button class="btn-editar" onclick="cargarResenaEnFormulario('${resena._id}')">Editar</button>
                        <button class="btn-eliminar" onclick="eliminarResena('${resena._id}')">Eliminar</button>
                    </div>
                </div>
            `;

            listaResenas.appendChild(tarjeta);
            });
    } catch (error) {
        console.error("Error al cargar reseñas:", error);
        listaResenas.innerHTML = `<p style='color: #dc2626;'>No se pudieron cargar las reseñas: ${error.message}</p>`;
    }
}


        // 9. Cargar los datos de una reseña en el formulario para editarla (UPDATE - PUT /resenas/:id)
        function cargarResenaEnFormulario(id) {
            const resena = resenasMemoria.find((r) => r._id === id);
            if (!resena) return;

            resenaInput.value = resena._id;
            resenaProductoInput.value = resena.productoId || resena.producto || "";
            resenaClienteInput.value = resena.cliente;
            resenaCalificacionInput.value = resena.calificacion;
            resenaEtiquetasInput.value = Array.isArray(resena.etiquetas) ? resena.etiquetas.join(", ") : "";
            resenaProsInput.value = resena.detalles?.pros || "";
            resenaContrasInput.value = resena.detalles?.contras || "";
            resenaComentarioInput.value = resena.comentario;

            tituloFormularioResena.textContent = "Editar Reseña";
            btnGuardarResena.textContent = "Actualizar Reseña";
            btnCancelarResena.style.display = "block";
            resenaProductoInput.focus();
        }


        // Cancelar edicion de reseña y limpiar el formulario
        function cancelarEdicionResena() {
            if (!formularioResena) return;
            formularioResena.reset();
            resenaInput.value = "";
            tituloFormularioResena.textContent = "Registrar Reseña";
            btnGuardarResena.textContent = "Guardar Reseña";
            btnCancelarResena.style.display = "none";
        }

        if (btnCancelarResena) {
            btnCancelarResena.addEventListener("click", cancelarEdicionResena);
        }


    // 10. Crear o Actualizar una reseña (POST /resenas o PUT /resenas/:id)
    if (formularioResena) {
        formularioResena.addEventListener("submit", async (event) => {
        event.preventDefault();

        const id = resenaInput.value;
        const producto = resenaProductoInput.value.trim();
        const cliente = resenaClienteInput.value.trim();
        const calificacion = Number(resenaCalificacionInput.value);
        const comentario = resenaComentarioInput.value.trim();

        const etiquetas = resenaEtiquetasInput.value
            .split(",")
            .map((tag) => tag.trim())
            .filter((tag) => tag !== "");

        const detalles = {
            pros: resenaProsInput.value.trim(),
            contras: resenaContrasInput.value.trim()
        }

        const datosResena = {
            producto,
            cliente,
            calificacion,
            comentario,
            etiquetas,
            detalles,
        };

        const textoOriginalBoton = btnGuardarResena.textContent;
        let guardada = false;

        try{
            btnGuardarResena.disabled = true;
            btnGuardarResena.textContent = "Guardando...";

            const respuesta = id
                ? await fetch(`${API_URL}/resenas/${id}`, {
                    method: "PUT",
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify(datosResena),
                })
                : await fetch(`${API_URL}/resenas`, {
                    method: "POST",
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify(datosResena),
                });

            const resultado = await respuesta.json().catch(() => ({}));
            if (!respuesta.ok) {
                throw new Error(resultado.mensaje || `La operación falló (${respuesta.status})`);
            }

            guardada = true;
            cancelarEdicionResena();
            await cargarResenas();
        } catch (error) {
            console.error("Error al guardar la reseña:", error);
            alert(`No se pudo guardar la reseña: ${error.message}`);
        } finally {
            btnGuardarResena.disabled = false;
            btnGuardarResena.textContent = guardada ? "Guardar Reseña" : textoOriginalBoton;
        }
    });
}


// 11. Eliminar una reseña (DELETE /resenas/:id)
async function eliminarResena(id) {
    const confirmar = confirm("¿Deseas eliminar esta reseña de la base de datos?");
    if (!confirmar) return;
    try{
        const respuesta = await fetch(`${API_URL}/resenas/${id}`, {
            method: "DELETE",
        });
        const resultado = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || `La eliminación falló (${respuesta.status})`);
        }

        if (resenaInput && resenaInput.value === id) {
            cancelarEdicionResena();
        }
        await cargarResenas();
    } catch (error) {
        console.error("Error al eliminar la reseña:", error);
        alert(`No se pudo eliminar la reseña: ${error.message}`);
    }
}

// llamado inicial al cargar la pagina
cargarProductos();
cargarContactos();
cargarResenas();