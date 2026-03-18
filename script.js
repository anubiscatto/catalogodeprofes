const profesoresLocales = [];

let profesorActual = null;
let estrellaSeleccionada = 0;

const contenedor = document.getElementById("profesores-lista");
const tipoFiltro = document.getElementById("tipo-filtro-calificacion");
const zonaPersonalizada = document.getElementById("personalizado-estrellas");

// Mostrar tarjeta HTML del profesor
function crearTarjetaProfesor(prof, index) {
  const div = document.createElement("div");
  div.classList.add("profesor");

  div.innerHTML = `
    <img src="${prof.foto}" alt="${prof.nombre}" class="foto-profesor">
    <h2>${prof.nombre}</h2>
    <p><strong>Cursos:</strong> ${prof.cursos.join(", ")}</p>
    <p><strong>Sedes:</strong> ${prof.sedes.join(", ")}</p>
    <p class="estrellas">⭐ ${prof.estrellas || "N/A"}</p>
    <button onclick="verComentarios('${prof.nombre}')">Ver Comentarios</button>
  `;

  contenedor.appendChild(div);
}

// Mostrar/ocultar filtros
let filtrosVisibles = false;
document.getElementById("toggle-filtros")?.addEventListener("click", () => {
  filtrosVisibles = !filtrosVisibles;
  document.getElementById("filtros-contenido").classList.toggle("oculto", !filtrosVisibles);
  document.getElementById("toggle-filtros").textContent = filtrosVisibles ? "Ocultar filtros" : "Mostrar filtros";
});

// Listeners de filtros
document.querySelectorAll(".filtro-sede").forEach(cb => cb.addEventListener("change", aplicarFiltros));
document.getElementById("filtro-curso")?.addEventListener("input", aplicarFiltros);

tipoFiltro?.addEventListener("change", () => {
  if (tipoFiltro.value === "personalizado") {
    zonaPersonalizada.classList.remove("oculto");
  } else {
    zonaPersonalizada.classList.add("oculto");
    estrellaSeleccionada = 0;
    document.querySelectorAll(".estrellas-selector span").forEach(s => s.classList.remove("activa"));
    aplicarFiltros();
  }
});

document.getElementById("limpiar-sedes")?.addEventListener("click", () => {
  document.querySelectorAll(".filtro-sede").forEach(cb => cb.checked = false);
  aplicarFiltros();
});

document.getElementById("limpiar-estrellas")?.addEventListener("click", () => {
  estrellaSeleccionada = 0;
  document.querySelectorAll(".estrellas-selector span").forEach(s => s.classList.remove("activa"));
  aplicarFiltros();
});

// Selector de estrellas personalizadas
document.querySelectorAll('.estrellas-selector span').forEach(estrella => {
  estrella.addEventListener('click', () => {
    const valor = parseInt(estrella.dataset.valor);
    estrellaSeleccionada = (valor === estrellaSeleccionada) ? 0 : valor;
    document.querySelectorAll('.estrellas-selector span').forEach((s, i) => {
      s.classList.toggle('activa', i < estrellaSeleccionada);
    });
    aplicarFiltros();
  });
});

// Aplicar filtros combinados
function aplicarFiltros() {
  const sedesSeleccionadas = Array.from(document.querySelectorAll(".filtro-sede:checked")).map(cb => cb.value);
  const cursoTexto = document.getElementById("filtro-curso")?.value.toLowerCase().trim() || "";
  const tipo = tipoFiltro?.value;

  contenedor.innerHTML = "";
  document.getElementById("mensaje-vacio")?.classList.add("oculto");
  let profesoresMostradosTotal = 0;

  const cumpleFiltros = prof => {
    const cumpleSede = sedesSeleccionadas.length === 0 || prof.sedes.some(s => sedesSeleccionadas.includes(s));
    const cumpleCurso = cursoTexto === "" || prof.cursos.some(c => c.toLowerCase().includes(cursoTexto));
    const cumpleEstrellas = tipo !== "personalizado" || (prof.estrellas && Math.floor(prof.estrellas) === estrellaSeleccionada);
    return cumpleSede && cumpleCurso && cumpleEstrellas;
  };

  const ordenar = (a, b) => {
    const ea = a.estrellas || 0;
    const eb = b.estrellas || 0;
    if (tipo === "asc") return ea - eb;
    if (tipo === "desc") return eb - ea;
    return 0;
  };

  const renderProfesores = lista => {
    const filtrados = lista.filter(cumpleFiltros).sort(ordenar);
    filtrados.forEach((prof, i) => crearTarjetaProfesor(prof, i));
    profesoresMostradosTotal += filtrados.length;
  };

  renderProfesores(profesoresLocales);

  db.collection("profesores")
    .where("aprobado", "==", true)
    .get()
    .then(snapshot => {
      const profesoresDB = [];
      snapshot.forEach(doc => profesoresDB.push(doc.data()));
      renderProfesores(profesoresDB);
      const mensaje = document.getElementById("mensaje-vacio");
      mensaje?.classList.toggle("oculto", profesoresMostradosTotal > 0);
    });
}

// Mostrar todos al cargar
aplicarFiltros();

// Entrar como administradora
function entrarComoAdmin() {
  const clave = prompt("Ingresa la clave de administradora:");
  if (clave === "isil2025") {
    const adminPanel = document.getElementById("admin-panel");
    if (adminPanel) {
      adminPanel.classList.remove("oculto");
      cargarProfesoresPendientes();
      cargarComentariosPendientes?.();
    } else {
      console.warn("No se encontró el panel de administración.");
    }
  } else {
    alert("Clave incorrecta.");
  }
}

// Cargar profesores pendientes
function cargarProfesoresPendientes() {
  const contenedor = document.getElementById("pendientes-container");
  contenedor.innerHTML = "<p>Cargando...</p>";

  db.collection("profesores")
    .where("aprobado", "==", false)
    .get()
    .then(snapshot => {
      contenedor.innerHTML = "";
      if (snapshot.empty) {
        contenedor.innerHTML = "<p>No hay profesores pendientes por aprobar.</p>";
        return;
      }

      snapshot.forEach(doc => {
        const prof = doc.data();
        const div = document.createElement("div");
        div.classList.add("profesor-pendiente");

        div.innerHTML = `
          <img src="${prof.foto}" alt="${prof.nombre}" class="foto-profesor" style="max-width:100px; border-radius:8px;">
          <h3>${prof.nombre}</h3>
          <p><strong>Cursos:</strong> ${prof.cursos.join(", ")}</p>
          <p><strong>Sedes:</strong> ${prof.sedes.join(", ")}</p>
          <button data-id="${doc.id}" class="aprobar-profesor">Aprobar</button>
          <button data-id="${doc.id}" class="rechazar-profesor">Eliminar</button>
        `;

        contenedor.appendChild(div);
      });

      document.querySelectorAll(".aprobar-profesor").forEach(btn => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          db.collection("profesores").doc(id).update({ aprobado: true }).then(() => {
            alert("Profesor aprobado.");
            cargarProfesoresPendientes();
            aplicarFiltros();
          });
        });
      });

      document.querySelectorAll(".rechazar-profesor").forEach(btn => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          if (confirm("¿Estás segura de eliminar este profesor?")) {
            db.collection("profesores").doc(id).delete().then(() => {
              alert("Profesor eliminado.");
              cargarProfesoresPendientes();
            });
          }
        });
      });
    })
    .catch(error => {
      contenedor.innerHTML = "<p>Error al cargar los profesores pendientes.</p>";
      console.error("Error cargando profesores:", error);
    });
}