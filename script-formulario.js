document.getElementById("form-profesor").addEventListener("submit", function (e) {
  e.preventDefault();

  const archivo = document.getElementById("prof-foto").files[0];
  const nombre = document.getElementById("prof-nombre").value.trim();
  const cursosInput = document.getElementById("prof-cursos").value.trim();
  const sedesInput = document.getElementById("prof-sedes").value.trim();

  // Validación básica de campos vacíos
  if (!nombre || !cursosInput || !sedesInput) {
    alert("Por favor, completa todos los campos de texto.");
    return;
  }

  // Validación de archivo
  if (!archivo) {
    alert("Por favor, selecciona una imagen.");
    return;
  }

  if (archivo.size > 1024 * 1024) {
    alert("La imagen no debe superar 1MB.");
    return;
  }

  const cursos = cursosInput.split(",").map(c => c.trim()).filter(c => c);
  const sedes = sedesInput.split(",").map(s => s.trim()).filter(s => s);

  if (cursos.length === 0 || sedes.length === 0) {
    alert("Por favor, ingresa al menos un curso y una sede.");
    return;
  }

  const img = new Image();
  const reader = new FileReader();

  reader.onload = function (e) {
    img.onload = function () {
      if (img.width !== img.height) {
        alert("La imagen debe ser cuadrada (mismo ancho y alto).");
        return;
      }

      subirImagenYGuardarDatos({ archivo, nombre, cursos, sedes });
    };
    img.src = e.target.result;
  };

  reader.readAsDataURL(archivo);
});

function subirImagenYGuardarDatos({ archivo, nombre, cursos, sedes }) {
  const storageRef = firebase.storage().ref();
  const nombreArchivo = `profesores/${Date.now()}_${archivo.name}`;
  const archivoRef = storageRef.child(nombreArchivo);

  archivoRef.put(archivo).then(snapshot => {
    return snapshot.ref.getDownloadURL();
  }).then(url => {
    const nuevoProfesor = {
      nombre,
      cursos,
      sedes,
      foto: url,
      estrellas: 0,
      aprobado: false
    };

    return db.collection("profesores").add(nuevoProfesor);
  }).then(() => {
    alert("Solicitud enviada correctamente. Espera aprobación del administrador.");
    document.getElementById("form-profesor").reset();
  }).catch(error => {
    console.error("Error al subir o guardar:", error);
    alert("Ocurrió un error al enviar el formulario.");
  });
}