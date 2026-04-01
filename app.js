// ============================================
// PetCare - App JavaScript
// ============================================

// Estado global
const appState = {
    isLoggedIn: false,
    userEmail: null,
    services: []
};

// URLs de la API
const API_BASE = 'http://127.0.0.1:8000';

// ============================================
// Funciones de Control de Tabs
// ============================================

/**
 * Cambia la sección activa y maneja restricciones de acceso
 * @param {string} tabName - Nombre del tab a activar
 */
function switchTab(tabName) {
    // Tabs protegidos que requieren login
    const protectedTabs = ['servicios', 'mascotas', 'reporte'];
    
    // Si está intentando acceder a un tab protegido sin estar logueado
    if (protectedTabs.includes(tabName) && !appState.isLoggedIn) {
        showAlert('Debes iniciar sesión primero', 'error');
        return;
    }
    
    // Quitar clase "active" de todos los sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Agregar clase "active" al section seleccionado
    const targetSection = document.getElementById(tabName);
    if (targetSection) {
        targetSection.classList.add('active');
        
        // Pre-llenar correo en reporte si el usuario está logueado
        if (tabName === 'reporte' && appState.isLoggedIn) {
            document.getElementById('reportSearchEmail').value = appState.userEmail;
        }
    }
}

/**
 * Desbloquea los tabs protegidos y actualiza la interfaz
 */
function unlockProtectedTabs() {
    const protectedLinks = document.querySelectorAll('[data-tab="servicios"], [data-tab="mascotas"], [data-tab="reporte"]');
    protectedLinks.forEach(link => {
        link.classList.remove('locked');
    });
}

/**
 * Bloquea los tabs protegidos
 */
function lockProtectedTabs() {
    const protectedLinks = document.querySelectorAll('[data-tab="servicios"], [data-tab="mascotas"], [data-tab="reporte"]');
    protectedLinks.forEach(link => {
        link.classList.add('locked');
    });
}

// ============================================
// Funciones de Alertas
// ============================================

/**
 * Muestra una alerta temporal
 * @param {string} message - Mensaje de la alerta
 * @param {string} type - Tipo: 'success' o 'error'
 * @param {number} duration - Duración en ms
 */
function showAlert(message, type = 'success', duration = 3000) {
    // Crear elemento alerta
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    alertDiv.style.position = 'fixed';
    alertDiv.style.top = '20px';
    alertDiv.style.right = '20px';
    alertDiv.style.zIndex = '2000';
    alertDiv.style.maxWidth = '400px';
    alertDiv.style.animation = 'fadeInSlideUp 300ms ease-out';
    
    document.body.appendChild(alertDiv);
    
    // Remover después de duration
    setTimeout(() => {
        alertDiv.style.animation = 'fadeOut 300ms ease-out forwards';
        setTimeout(() => alertDiv.remove(), 300);
    }, duration);
}

// ============================================
// Funciones de API
// ============================================

/**
 * Hace una solicitud GET a la API
 */
async function fetchGet(endpoint) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error('Error en GET:', error);
        showAlert('Error al conectar con el servidor', 'error');
        return null;
    }
}

/**
 * Hace una solicitud POST a la API
 */
async function fetchPost(endpoint, body) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || `HTTP error! status: ${response.status}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('Error en POST:', error);
        throw error;
    }
}

// ============================================
// Funciones de Formularios
// ============================================

/**
 * Maneja el formulario de saludo (Inicio)
 */
async function handleGreeting(e) {
    e.preventDefault();
    
    const name = document.getElementById('greetingName').value.trim();
    
    if (!name) {
        showAlert('Ingresa tu nombre', 'error');
        return;
    }
    
    try {
        const data = await fetchGet(`/bienvenido/${name}`);
        showAlert(`¡${data.mensaje}!`, 'success');
        document.getElementById('greetingName').value = '';
    } catch (error) {
        showAlert('Error al procesar tu saludo', 'error');
    }
}

/**
 * Maneja el formulario de registro
 */
async function handleRegistration(e) {
    e.preventDefault();
    
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirm = document.getElementById('registerConfirm').value;
    
    if (!email || !password || !confirm) {
        showAlert('Completa todos los campos', 'error');
        return;
    }
    
    if (password !== confirm) {
        showAlert('Las contraseñas no coinciden', 'error');
        return;
    }
    
    try {
        const data = await fetchPost('/register', {
            correo: email,
            contrasena: password
        });
        showAlert('¡Cuenta creada exitosamente!', 'success');
        
        // Limpiar formulario
        document.querySelector('.registration-form').reset();
    } catch (error) {
        showAlert(`Error: ${error.message}`, 'error');
    }
}

/**
 * Maneja el formulario de login
 */
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    if (!email || !password) {
        showAlert('Completa todos los campos', 'error');
        return;
    }
    
    try {
        const data = await fetchPost('/login', {
            correo: email,
            contrasena: password
        });
        
        // Login exitoso
        appState.isLoggedIn = true;
        appState.userEmail = email;
        
        // Actualizar interfaz
        document.getElementById('userName').textContent = email;
        unlockProtectedTabs();
        
        showAlert(`¡Bienvenido, ${email}!`, 'success');
        document.querySelector('.login-form').reset();
        
        // Cargar servicios
        loadServices();
        
        // Cambiar a tab de inicio
        switchTab('inicio');
    } catch (error) {
        showAlert(`Error de login: ${error.message}`, 'error');
    }
}

/**
 * Maneja el logout
 */
function logout() {
    appState.isLoggedIn = false;
    appState.userEmail = null;
    
    // Actualizar interfaz
    document.getElementById('userName').textContent = 'Usuario';
    lockProtectedTabs();
    
    showAlert('Sesión cerrada', 'success');
    
    // Volver a acceso
    switchTab('acceso');
}

/**
 * Maneja agregar servicio
 */
async function handleAddService(e) {
    e.preventDefault();
    
    const name = document.getElementById('serviceName').value.trim();
    const price = document.getElementById('servicePrice').value;
    
    if (!name || !price) {
        showAlert('Completa todos los campos', 'error');
        return;
    }
    
    try {
        const data = await fetchPost('/agregar-servicio', {
            nombre: name,
            precio: parseFloat(price)
        });
        
        showAlert('Servicio agregado exitosamente', 'success');
        document.querySelector('.service-form').reset();
        
        // Recargar servicios
        loadServices();
    } catch (error) {
        showAlert(`Error: ${error.message}`, 'error');
    }
}

/**
 * Maneja el registro de mascota
 */
async function handleAddPet(e) {
    e.preventDefault();
    
    const ownerEmail = document.getElementById('petOwnerEmail').value.trim();
    const petName = document.getElementById('petName').value.trim();
    const serviceType = document.getElementById('petService').value;
    const date = document.getElementById('petDate').value;
    
    if (!ownerEmail || !petName || !serviceType || !date) {
        showAlert('Completa todos los campos', 'error');
        return;
    }
    
    try {
        const data = await fetchPost('/registrar-mascota', {
            correo: ownerEmail,
            nombre: petName,
            tipo_servicio: serviceType,
            fecha: date
        });
        
        showAlert('Mascota registrada exitosamente', 'success');
        document.querySelector('.pet-form').reset();
        
        // Cargar mascotas si es el correo del usuario
        if (ownerEmail === appState.userEmail) {
            loadPets(ownerEmail);
        }
    } catch (error) {
        showAlert(`Error: ${error.message}`, 'error');
    }
}

/**
 * Maneja la búsqueda de mascotas
 */
async function handlePetSearch(e) {
    e.preventDefault();
    
    const email = document.getElementById('searchPetEmail').value.trim();
    
    if (!email) {
        showAlert('Ingresa un correo', 'error');
        return;
    }
    
    await loadPets(email);
}

/**
 * Maneja la búsqueda de reporte
 */
async function handleReportSearch(e) {
    e.preventDefault();
    
    const email = document.getElementById('reportSearchEmail').value.trim();
    
    if (!email) {
        showAlert('Ingresa un correo', 'error');
        return;
    }
    
    await loadReport(email);
}

// ============================================
// Funciones de Carga de Datos
// ============================================

/**
 * Carga y renderiza servicios
 */
async function loadServices() {
    try {
        const data = await fetchGet('/servicios');
        
        if (!data || !data.servicios) {
            showAlert('Error al cargar servicios', 'error');
            return;
        }
        
        appState.services = data.servicios;
        
        // Actualizar lista de servicios
        renderServicesList(data.servicios);
        
        // Actualizar select de servicios
        updateServiceSelect(data.servicios);
    } catch (error) {
        console.error('Error al cargar servicios:', error);
    }
}

/**
 * Renderiza la lista de servicios
 */
function renderServicesList(services) {
    const servicesList = document.getElementById('servicesList');
    
    if (!services || services.length === 0) {
        servicesList.innerHTML = '<li>No hay servicios registrados</li>';
        return;
    }
    
    servicesList.innerHTML = services.map(service => `
        <li>
            <strong>${service.nombre}</strong> - $${parseFloat(service.precio).toFixed(2)}
        </li>
    `).join('');
}

/**
 * Actualiza el select de servicios en el formulario de mascotas
 */
function updateServiceSelect(services) {
    const select = document.getElementById('petService');
    
    // Mantener la primera opción vacía
    const defaultOption = select.querySelector('option:first-child');
    
    // Remover opciones anteriores (excepto la primera)
    Array.from(select.options).slice(1).forEach(option => option.remove());
    
    // Agregar nuevas opciones
    services.forEach(service => {
        const option = document.createElement('option');
        option.value = service.nombre;
        option.textContent = `${service.nombre} - $${parseFloat(service.precio).toFixed(2)}`;
        select.appendChild(option);
    });
}

/**
 * Carga y renderiza mascotas de un correo
 */
async function loadPets(email) {
    try {
        const data = await fetchGet(`/mascotas/${email}`);
        
        if (!data) {
            showAlert('Error al cargar mascotas', 'error');
            return;
        }
        
        const resultsDiv = document.getElementById('petSearchResults');
        
        if (!data.mascotas || data.mascotas.length === 0) {
            resultsDiv.innerHTML = '<p>No hay mascotas registradas para este correo</p>';
            return;
        }
        
        // Renderizar como cards
        resultsDiv.innerHTML = data.mascotas.map(pet => `
            <div style="background: #fff; padding: 1rem; margin: 0.5rem 0; border-radius: 8px; border-left: 4px solid #0ea5a0;">
                <h4 style="margin: 0 0 0.5rem 0; color: #1f2937;">${pet.nombre}</h4>
                <p style="margin: 0.25rem 0; color: #6b7280;"><strong>Correo:</strong> ${pet.correo}</p>
                <p style="margin: 0.25rem 0; color: #6b7280;"><strong>Servicio:</strong> ${pet.tipo_servicio}</p>
                <p style="margin: 0.25rem 0; color: #6b7280;"><strong>Fecha:</strong> ${pet.fecha}</p>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error al cargar mascotas:', error);
        showAlert('Error al cargar mascotas', 'error');
    }
}

/**
 * Carga y renderiza reporte
 */
async function loadReport(email) {
    try {
        const data = await fetchGet(`/reporte/${email}`);
        
        if (!data) {
            showAlert('Error al cargar reporte', 'error');
            return;
        }
        
        const resultsDiv = document.getElementById('reportResults');
        
        // Renderizar stat boxes
        const statsHTML = `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 2rem;">
                <div style="background: #fff; padding: 1.5rem; border-radius: 10px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.07); border-top: 4px solid #0ea5a0;">
                    <p style="margin: 0 0 0.5rem 0; color: #6b7280; font-size: 0.9rem;">Cantidad de servicios</p>
                    <h3 style="margin: 0; color: #1f2937; font-size: 2rem;">${data.cantidad_servicios || 0}</h3>
                </div>
                <div style="background: #fff; padding: 1.5rem; border-radius: 10px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.07); border-top: 4px solid #10b981;">
                    <p style="margin: 0 0 0.5rem 0; color: #6b7280; font-size: 0.9rem;">Total gastado</p>
                    <h3 style="margin: 0; color: #1f2937; font-size: 2rem;">$${parseFloat(data.total_gastado || 0).toFixed(2)}</h3>
                </div>
                <div style="background: #fff; padding: 1.5rem; border-radius: 10px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.07); border-top: 4px solid #6366f1;">
                    <p style="margin: 0 0 0.5rem 0; color: #6b7280; font-size: 0.9rem;">Correo</p>
                    <p style="margin: 0; color: #1f2937; font-weight: 500; word-break: break-all;">${data.correo}</p>
                </div>
            </div>
        `;
        
        // Renderizar servicios usados como tags
        let servicesHTML = '';
        if (data.servicios && data.servicios.length > 0) {
            servicesHTML = `
                <div style="margin-top: 1.5rem;">
                    <p style="margin: 0 0 1rem 0; color: #6b7280; font-weight: 500;">Servicios utilizados:</p>
                    <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
                        ${data.servicios.map(service => `
                            <span style="background: #d1fae5; color: #047857; padding: 0.5rem 1rem; border-radius: 20px; font-size: 0.9rem;">${service}</span>
                        `).join('')}
                    </div>
                </div>
            `;
        }
        
        resultsDiv.innerHTML = statsHTML + servicesHTML;
    } catch (error) {
        console.error('Error al cargar reporte:', error);
        showAlert('Error al cargar reporte', 'error');
    }
}

// ============================================
// Inicialización
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Bloquear tabs protegidos inicialmente
    lockProtectedTabs();
    
    // Evento: Botón logout
    document.getElementById('logoutBtn').addEventListener('click', logout);
    
    // Evento: Formulario de saludo
    document.querySelector('.greeting-form').addEventListener('submit', handleGreeting);
    
    // Evento: Formulario de registro
    document.querySelector('.registration-form').addEventListener('submit', handleRegistration);
    
    // Evento: Formulario de login
    document.querySelector('.login-form').addEventListener('submit', handleLogin);
    
    // Evento: Formulario de servicio
    document.querySelector('.service-form').addEventListener('submit', handleAddService);
    
    // Evento: Formulario de mascota
    document.querySelector('.pet-form').addEventListener('submit', handleAddPet);
    
    // Evento: Búsqueda de mascotas
    document.querySelector('.pet-search-form').addEventListener('submit', handlePetSearch);
    
    // Evento: Búsqueda de reporte
    document.querySelector('.report-search-form').addEventListener('submit', handleReportSearch);
    
    // Evento: Links de navegación
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const tabName = link.getAttribute('data-tab');
            switchTab(tabName);
        });
    });
    
    // Marcar enlace activo en la navegación
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });
    
    // Inicializar con "Inicio" activo
    document.querySelector('[data-tab="inicio"]').classList.add('active');
});
