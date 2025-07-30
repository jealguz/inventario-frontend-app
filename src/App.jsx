import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import ProductForm from './ProductForm';
import SupplierList from './SupplierList';
import InventoryHistory from './InventoryHistory';
import './App.css';

// NUEVO: Importar el nuevo componente BarSection
import BarSection from './BarSection';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function App() {
    // --- Estados de la aplicación ---
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showProductForm, setShowProductForm] = useState(false);
    const [productToEdit, setProductToEdit] = useState(null);
    const [currentView, setCurrentView] = useState('products'); // Mantienes 'products' como default
    const [editingCell, setEditingCell] = useState(null);
    const [tempCellValue, setTempCellValue] = useState('');

    const [searchTerm, setSearchTerm] = useState('');

    const [suppliersForNav, setSuppliersForNav] = useState([]);
    const [suppliersNavLoading, setSuppliersNavLoading] = useState(true);
    const [suppliersNavError, setSuppliersNavError] = useState(null);
    const [selectedSupplierId, setSelectedSupplierId] = useState(null);
    // Mantendremos selectedCategoryNav para la categoría "Bar" específica
    const [selectedCategoryNav, setSelectedCategoryNav] = useState(null);
    const [message, setMessage] = useState('');

    // ESTADOS PARA LOS NUEVOS MODALES
    const [showBajaModal, setShowBajaModal] = useState(false);
    const [showDanadoModal, setShowDanadoModal] = useState(false);
    const [selectedProductForAction, setSelectedProductForAction] = useState(null);
    const [actionQuantity, setActionQuantity] = useState('');
    const [actionDescription, setActionDescription] = useState('');

    // ESTADO PARA "Pendientes de Compra por Categoría"
    const [showCategoryOrders, setShowCategoryOrders] = useState(false);

    console.log('App.jsx - Definición inicial de categories:', [
        { name: 'Bar', value: 'Bar' },
        { name: 'Cocina', value: 'Cocina' },
    ]);

    // MODIFICACIÓN CLAVE: Solo la categoría "Bar"
    // ¡Importante! Aquí solo tienes 'Bar'. Si en el futuro añades más categorías, esta lista crecerá.
    const categories = [
        { name: 'Bar', value: 'Bar' },
        { name: 'Cocina', value: 'Cocina' },
    ];

    // --- Funciones de Fetch de Datos ---

    const fetchProducts = useCallback(async (currentSearchTerm = '', categoryFilter = null, supplierFilter = null) => {
        console.log('🔄 fetchProducts: Iniciando...');
        console.log('   currentSearchTerm:', currentSearchTerm);
        console.log('   categoryFilter:', categoryFilter);
        console.log('   supplierFilter:', supplierFilter);
        try {
            setLoading(true);
            const params = { search: currentSearchTerm };
            if (categoryFilter) {
                params.category = categoryFilter;
            }
            if (supplierFilter) {
                params.supplierId = supplierFilter;
            }
            console.log('   fetchProducts: URL de la API:', `${API_BASE_URL}/api/products`);
            console.log('   fetchProducts: Parámetros de la solicitud:', params);
            const response = await axios.get(`${API_BASE_URL}/api/products`, {
                params: params
            });

            console.log('   fetchProducts: Respuesta de la API:', response.data);
            // *** AJUSTE CLAVE 1: Validar que response.data sea un array ***
            if (Array.isArray(response.data)) {
                console.log('   fetchProducts: Datos de productos recibidos correctamente (es un array). Cantidad:', response.data.length);
                setProducts(response.data);
                setError(null);
            } else {
                console.error("⛔ fetchProducts: La respuesta de /api/products NO es un array. Se recibió:", response.data);
                setProducts([]); // Asegura que 'products' sea un array vacío
                setError("Error: El formato de los datos de productos es inesperado. Se esperaba un array.");
            }
        } catch (err) {
            console.error("❌ Error al obtener los productos:", err.response ? err.response.data : err.message);
            setError("No se pudieron cargar los productos. Asegúrate de que el backend esté corriendo y devuelva un array de productos.");
            setProducts([]); // *** AJUSTE CLAVE 2: Asegura que 'products' sea un array vacío en caso de error ***
        } finally {
            setLoading(false);
            console.log('✅ fetchProducts: Finalizado.');
        }
    }, [API_BASE_URL]);

    const fetchSuppliersForNav = useCallback(async () => {
        console.log('🔄 fetchSuppliersForNav: Iniciando...');
        try {
            setSuppliersNavLoading(true);
            console.log('   fetchSuppliersForNav: URL de la API:', `${API_BASE_URL}/api/suppliers`);
            const response = await axios.get(`${API_BASE_URL}/api/suppliers`);
            console.log('   fetchSuppliersForNav: Respuesta de la API:', response.data);
            // Asegúrate también de que los proveedores son un array
            if (Array.isArray(response.data)) {
                console.log('   fetchSuppliersForNav: Datos de proveedores recibidos correctamente (es un array). Cantidad:', response.data.length);
                setSuppliersForNav(response.data);
                setSuppliersNavError(null);
            } else {
                console.error("⛔ fetchSuppliersForNav: La respuesta de /api/suppliers NO es un array. Se recibió:", response.data);
                setSuppliersForNav([]);
                setSuppliersNavError("Error: Formato de datos de proveedores inesperado. Se esperaba un array.");
            }
        } catch (err) {
            console.error("❌ Error al obtener proveedores para la navegación:", err.response ? err.response.data : err.message);
            setSuppliersNavError("No se pudieron cargar los proveedores para la navegación.");
            setSuppliersForNav([]); // Asegura un array vacío en caso de error
        } finally {
            setSuppliersNavLoading(false);
            console.log('✅ fetchSuppliersForNav: Finalizado.');
        }
    }, [API_BASE_URL]);

    // --- Efectos (useEffect) ---

    useEffect(() => {
        console.log('🚀 useEffect: Montaje inicial o cambio de fetchSuppliersForNav. Llamando a fetchSuppliersForNav...');
        fetchSuppliersForNav();
    }, [fetchSuppliersForNav]);

    useEffect(() => {
        let categoryToFetch = null;
        let supplierToFetch = null;

        console.log('🚀 useEffect: currentView ha cambiado o dependencia de fetchProducts.');
        console.log('   currentView:', currentView);
        console.log('   selectedSupplierId:', selectedSupplierId);
        console.log('   selectedCategoryNav:', selectedCategoryNav);
        console.log('   searchTerm:', searchTerm);
        console.log('   showCategoryOrders:', showCategoryOrders);


        if (currentView === 'history' || currentView === 'suppliers' || currentView === 'bar_section') {
            console.log('   useEffect: Vista actual no requiere fetch de productos. Saliendo.');
            return;
        }

        if (currentView === 'products') {
            supplierToFetch = selectedSupplierId;
            categoryToFetch = null;
            console.log('   useEffect: Vista "products". Filtrando por proveedor:', supplierToFetch);
        } else if (currentView === 'category_view' && selectedCategoryNav) {
            categoryToFetch = selectedCategoryNav;
            supplierToFetch = null;
            console.log('   useEffect: Vista "category_view". Filtrando por categoría:', categoryToFetch);
        } else if (currentView === 'products_to_order') {
            categoryToFetch = null;
            supplierToFetch = null;
            console.log('   useEffect: Vista "products_to_order". No hay filtros de categoría/proveedor.');
        }

        if (!showCategoryOrders) {
            console.log('   useEffect: showCategoryOrders es false. Llamando a fetchProducts con filtros calculados.');
            fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
        } else {
            console.log('   useEffect: showCategoryOrders es true. No se llama a fetchProducts directamente aquí para la tabla principal.');
            // Aquí no se llama fetchProducts si showCategoryOrders es true porque
            // la lógica de `productsToOrderByCategory` ya filtra los `productsToOrder`.
            // Podrías añadir un fetch específico para órdenes si la lógica es más compleja
            // y requiere una API diferente.
        }

    }, [currentView, selectedSupplierId, selectedCategoryNav, searchTerm, fetchProducts, showCategoryOrders]);

    // --- Manejadores de Eventos y Lógica de Negocio ---

    const handleProductAdded = () => {
        console.log('🔄 handleProductAdded: Producto añadido. Refrescando productos...');
        let categoryToFetch = null;
        let supplierToFetch = null;
        if (currentView === 'category_view' && selectedCategoryNav) {
            categoryToFetch = selectedCategoryNav;
        } else if (currentView === 'products' && selectedSupplierId) {
            supplierToFetch = selectedSupplierId;
        }
        fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
        setShowProductForm(false);
        setProductToEdit(null);
    };

    const handleProductUpdated = () => {
        console.log('🔄 handleProductUpdated: Producto actualizado. Refrescando productos...');
        let categoryToFetch = null;
        let supplierToFetch = null;
        if (currentView === 'category_view' && selectedCategoryNav) {
            categoryToFetch = selectedCategoryNav;
        } else if (currentView === 'products' && selectedSupplierId) {
            supplierToFetch = selectedSupplierId;
        }
        fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
        setShowProductForm(false);
        setProductToEdit(null);
    };

    const handleDeleteProduct = async (productId) => {
        console.log('🔄 handleDeleteProduct: Intentando eliminar producto con ID:', productId);
        if (window.confirm('¿Estás seguro de que quieres eliminar este producto?')) {
            try {
                await axios.delete(`${API_BASE_URL}/api/products/${productId}`);
                console.log('✅ handleDeleteProduct: Producto eliminado en el backend. Refrescando lista.');
                let categoryToFetch = null;
                let supplierToFetch = null;
                if (currentView === 'category_view' && selectedCategoryNav) {
                    categoryToFetch = selectedCategoryNav;
                } else if (currentView === 'products' && selectedSupplierId) {
                    supplierToFetch = selectedSupplierId;
                }
                fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
                setMessage(`Producto con ID ${productId} eliminado.`);
            } catch (err) {
                console.error("❌ Error al eliminar el producto:", err.response ? err.response.data : err.message);
                setError('Error al eliminar el producto.');
            } finally {
                setTimeout(() => { setMessage(''); setError(''); }, 5000);
            }
        }
    };

    const handleEditProduct = (product) => {
        console.log('🔄 handleEditProduct: Editando producto:', product);
        setProductToEdit(product);
        setShowProductForm(true);
        setEditingCell(null);
    };

    const handleCancelProductEdit = () => {
        console.log('🔄 handleCancelProductEdit: Cancelando edición de producto.');
        setProductToEdit(null);
        setShowProductForm(false);
    };

    const editableFields = ['stock_minimo', 'inventario_actual'];

    const handleDoubleClick = (productId, fieldName, currentValue) => {
        console.log(`🔄 handleDoubleClick: Editando celda. Producto ID: ${productId}, Campo: ${fieldName}, Valor Actual: ${currentValue}`);
        if (editableFields.includes(fieldName)) {
            setEditingCell({ productId, fieldName });
            setTempCellValue(currentValue);
        }
    };

    const handleChange = (e) => {
        console.log('🔄 handleChange: Cambiando valor temporal de celda a:', e.target.value);
        setTempCellValue(e.target.value);
    };

    const handleSaveInlineEdit = async (productId, fieldName, newValue) => {
        console.log(`🔄 handleSaveInlineEdit: Guardando edición en línea. Producto ID: ${productId}, Campo: ${fieldName}, Nuevo Valor: ${newValue}`);
        try {
            const parsedValue = parseInt(newValue);
            if (isNaN(parsedValue)) {
                alert('Por favor, ingresa un número válido.');
                setEditingCell(null); // Resetear aquí si el valor no es válido
                console.warn('⚠️ handleSaveInlineEdit: Valor ingresado no es un número válido.');
                return;
            }

            const productToUpdate = products.find(p => p.id === productId);
            if (!productToUpdate) {
                console.error('❌ handleSaveInlineEdit: Producto no encontrado para actualización en línea con ID:', productId);
                throw new Error('Producto no encontrado para actualización en línea.');
            }
            console.log('   handleSaveInlineEdit: Producto a actualizar:', productToUpdate);

            let updateData = { ...productToUpdate, [fieldName]: parsedValue };
            if (fieldName === 'stock_minimo') {
                updateData.stock_maximo = Math.ceil(parsedValue * 1.30);
                updateData.cantidad_solicitada = Math.max(0, updateData.stock_maximo - updateData.inventario_actual);
                console.log('   handleSaveInlineEdit: Campo stock_minimo actualizado. Calculando stock_maximo y cantidad_solicitada.');
            } else if (fieldName === 'inventario_actual') {
                updateData.cantidad_solicitada = Math.max(0, updateData.stock_maximo - parsedValue);
                console.log('   handleSaveInlineEdit: Campo inventario_actual actualizado. Calculando cantidad_solicitada.');
            }
            // Eliminar la propiedad 'Supplier' para evitar problemas si el backend espera solo IDs
            delete updateData.Supplier;
            console.log('   handleSaveInlineEdit: Datos a enviar al backend:', updateData);

            await axios.put(`${API_BASE_URL}/api/products/${productId}`, updateData);
            console.log('✅ handleSaveInlineEdit: Producto actualizado en el backend. Refrescando lista.');

            let categoryToFetch = null;
            let supplierToFetch = null;
            if (currentView === 'category_view' && selectedCategoryNav) {
                categoryToFetch = selectedCategoryNav;
            } else if (currentView === 'products' && selectedSupplierId) {
                supplierToFetch = selectedSupplierId;
            }
            await fetchProducts(searchTerm, categoryToFetch, supplierToFetch);

            setEditingCell(null);
            setMessage('¡Producto actualizado exitosamente!');

        } catch (err) {
            console.error("❌ Error al actualizar el producto en línea:", err.response ? err.response.data : err.message);
            setError('Error al guardar el cambio. Verifica que el valor sea válido y el backend esté funcionando.');
            // Refrescar productos para revertir el estado si hubo un error en la actualización.
            let categoryToFetch = null;
            let supplierToFetch = null;
            if (currentView === 'category_view' && selectedCategoryNav) {
                categoryToFetch = selectedCategoryNav;
            } else if (currentView === 'products' && selectedSupplierId) {
                supplierToFetch = selectedSupplierId;
            }
            await fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
            setEditingCell(null); // Asegúrate de salir del modo de edición
        } finally {
            setTimeout(() => {
                setMessage('');
                setError('');
            }, 5000);
        }
    };

    const handleBlur = (productId, fieldName) => {
        console.log('🔄 handleBlur: Campo perdió el foco. Llamando a handleSaveInlineEdit.');
        handleSaveInlineEdit(productId, fieldName, tempCellValue);
    };

    const handleKeyDown = (e, productId, fieldName) => {
        console.log('🔄 handleKeyDown: Tecla presionada:', e.key);
        if (e.key === 'Enter') {
            e.target.blur(); // Activa handleBlur
        } else if (e.key === 'Escape') {
            console.log('   handleKeyDown: Escape presionado. Cancelando edición.');
            setEditingCell(null);
            // Restaurar el valor original si se cancela
            const originalValue = products.find(p => p.id === productId)?.[fieldName];
            setTempCellValue(originalValue !== undefined ? originalValue.toString() : '');
        }
    };

    const handleActivateHighSeason = async () => {
        console.log('🔄 handleActivateHighSeason: Iniciando activación de temporada alta.');
        if (window.confirm('¿Estás seguro de que quieres activar la temporada alta (aumentar Stock Mínimo en 30% para todos los productos)? Esto también ajustará el Stock Máximo y la Cantidad Solicitada.')) {
            try {
                setLoading(true);
                await axios.post(`${API_BASE_URL}/api/products/activate-high-season`);
                setMessage('¡Temporada alta activada y productos ajustados!');
                console.log('✅ handleActivateHighSeason: Temporada alta activada en el backend. Refrescando lista.');
                let categoryToFetch = null;
                let supplierToFetch = null;
                if (currentView === 'category_view' && selectedCategoryNav) {
                    categoryToFetch = selectedCategoryNav;
                } else if (currentView === 'products') {
                    supplierToFetch = selectedSupplierId;
                }
                fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
            } catch (err) {
                console.error("❌ Error al activar temporada alta:", err.response ? err.response.data : err.message);
                setError('Error al activar la temporada alta.');
            } finally {
                setLoading(false);
                setTimeout(() => { setMessage(''); setError(''); }, 5000);
            }
        }
    };

    const handleDeactivateHighSeason = async () => {
        console.log('🔄 handleDeactivateHighSeason: Iniciando desactivación de temporada alta.');
        if (window.confirm('¿Estás seguro de que quieres desactivar la temporada alta (restaurar Stock Mínimo a valores base para todos los productos)? Esto también ajustará el Stock Máximo y la Cantidad Solicitada.')) {
            try {
                setLoading(true);
                await axios.post(`${API_BASE_URL}/api/products/deactivate-high-season`);
                setMessage('¡Temporada alta desactivada y productos restaurados!');
                console.log('✅ handleDeactivateHighSeason: Temporada alta desactivada en el backend. Refrescando lista.');
                let categoryToFetch = null;
                let supplierToFetch = null;
                if (currentView === 'category_view' && selectedCategoryNav) {
                    categoryToFetch = selectedCategoryNav;
                } else if (currentView === 'products') {
                    supplierToFetch = selectedSupplierId;
                }
                fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
            } catch (err) {
                console.error("❌ Error al desactivar temporada alta:", err.response ? err.response.data : err.message);
                setError('Error al desactivar la temporada alta.');
            } finally {
                setLoading(false);
                setTimeout(() => { setMessage(''); setError(''); }, 5000);
            }
        }
    };

    const handlePrint = () => {
        console.log('🔄 handlePrint: Activando la función de impresión del navegador.');
        window.print();
    };

    const openBajaModal = (product) => {
        console.log('🔄 openBajaModal: Abriendo modal de baja para producto:', product.descripcion);
        setSelectedProductForAction(product);
        setActionQuantity('');
        setActionDescription('');
        setShowBajaModal(true);
    };

    const closeBajaModal = () => {
        console.log('🔄 closeBajaModal: Cerrando modal de baja.');
        setShowBajaModal(false);
        setSelectedProductForAction(null);
    };

    const submitBaja = async () => {
        console.log('🔄 submitBaja: Intentando registrar baja.');
        if (!selectedProductForAction || !actionQuantity) {
            alert('Por favor, ingresa una cantidad válida.');
            console.warn('⚠️ submitBaja: Faltan datos (producto o cantidad).');
            return;
        }
        const quantity = parseInt(actionQuantity);
        if (isNaN(quantity) || quantity <= 0) {
            alert('La cantidad debe ser un número positivo.');
            console.warn('⚠️ submitBaja: Cantidad no es un número positivo.');
            return;
        }
        if (quantity > selectedProductForAction.inventario_actual) {
            alert('La cantidad a dar de baja no puede ser mayor que el inventario actual.');
            console.warn('⚠️ submitBaja: Cantidad a dar de baja excede el inventario actual.');
            return;
        }

        try {
            setLoading(true);
            console.log('   submitBaja: Enviando solicitud de baja para producto ID:', selectedProductForAction.id);
            console.log('   submitBaja: Datos de baja:', { quantity, description: actionDescription });
            await axios.post(`${API_BASE_URL}/api/products/${selectedProductForAction.id}/baja`, {
                quantity,
                description: actionDescription,
            });
            setMessage(`¡${quantity} unidades de "${selectedProductForAction.descripcion}" dadas de baja exitosamente!`);
            console.log('✅ submitBaja: Baja registrada en el backend. Refrescando lista.');
            let categoryToFetch = null;
            let supplierToFetch = null;
            if (currentView === 'category_view' && selectedCategoryNav) {
                categoryToFetch = selectedCategoryNav;
            } else if (currentView === 'products') {
                supplierToFetch = selectedSupplierId;
            }
            fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
            closeBajaModal();
        } catch (err) {
            console.error("❌ Error al dar de baja el producto:", err.response ? err.response.data : err.message);
            setError(`Error al dar de baja: ${err.response?.data?.error || err.message}`);
        } finally {
            setLoading(false);
            setTimeout(() => { setMessage(''); setError(''); }, 5000);
        }
    };

    const openDanadoModal = (product) => {
        console.log('🔄 openDanadoModal: Abriendo modal de producto dañado para:', product.descripcion);
        setSelectedProductForAction(product);
        setActionQuantity('');
        setActionDescription('');
        setShowDanadoModal(true);
    };

    const closeDanadoModal = () => {
        console.log('🔄 closeDanadoModal: Cerrando modal de producto dañado.');
        setShowDanadoModal(false);
        setSelectedProductForAction(null);
    };

    const submitDanado = async () => {
        console.log('🔄 submitDanado: Intentando registrar producto dañado.');
        if (!selectedProductForAction || !actionQuantity) {
            alert('Por favor, ingresa una cantidad válida.');
            console.warn('⚠️ submitDanado: Faltan datos (producto o cantidad).');
            return;
        }
        const quantity = parseInt(actionQuantity);
        if (isNaN(quantity) || quantity <= 0) {
            alert('La cantidad debe ser un número positivo.');
            console.warn('⚠️ submitDanado: Cantidad no es un número positivo.');
            return;
        }
        if (quantity > selectedProductForAction.inventario_actual) {
            alert('La cantidad de productos dañados no puede ser mayor que el inventario actual.');
            console.warn('⚠️ submitDanado: Cantidad de dañados excede el inventario actual.');
            return;
        }
        // Agrega una validación para la descripción de dañado
        if (!actionDescription.trim()) {
            alert('Por favor, proporciona una descripción para el producto dañado.');
            console.warn('⚠️ submitDanado: Descripción del producto dañado está vacía.');
            return;
        }

        try {
            setLoading(true);
            console.log('   submitDanado: Enviando solicitud de dañado para producto ID:', selectedProductForAction.id);
            console.log('   submitDanado: Datos de dañado:', { quantity, description: actionDescription });
            await axios.post(`${API_BASE_URL}/api/products/${selectedProductForAction.id}/danado`, {
                quantity,
                description: actionDescription,
            });
            setMessage(`¡${quantity} unidades de "${selectedProductForAction.descripcion}" marcadas como dañadas y dadas de baja!`);
            console.log('✅ submitDanado: Producto dañado registrado en el backend. Refrescando lista.');
            let categoryToFetch = null;
            let supplierToFetch = null;
            if (currentView === 'category_view' && selectedCategoryNav) {
                categoryToFetch = selectedCategoryNav;
            } else if (currentView === 'products') {
                supplierToFetch = selectedSupplierId;
            }
            fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
            closeDanadoModal();
        } catch (err) {
            console.error("❌ Error al marcar producto como dañado:", err.response ? err.response.data : err.message);
            setError(`Error al marcar como dañado: ${err.response?.data?.error || err.message}`);
        } finally {
            setLoading(false);
            setTimeout(() => { setMessage(''); setError(''); }, 5000);
        }
    };

    // Lógica de filtrado de productos para mostrar en la tabla principal
    // *** AJUSTE CLAVE 3: Asegura que 'products' sea un array antes de intentar filtrar ***
    // Añadido console.log para el estado de products antes de filtrar
    console.log('DEBUG: Estado actual de products antes de filtrar:', products);
    const filteredProducts = products && Array.isArray(products) ? products.filter(product => {
        const matchesSearch = searchTerm === '' ||
            product.referencia_articulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
            product.descripcion.toLowerCase().includes(searchTerm.toLowerCase());

        let matchesCategory = true;
        // Si estamos en la vista de categoría Y la categoría 'Bar' está seleccionada
        // Este filtro es para el botón "Bar (Inventario)", no para la "Sección del Bar (Nueva)"
        if (currentView === 'category_view' && selectedCategoryNav === 'Bar') {
            matchesCategory = product.category === 'Bar';
        }

        let matchesSupplier = true;
        // Si estamos en la vista de productos Y hay un proveedor seleccionado en el nav
        // Este filtro es para la tabla principal, no para los botones del nav.
        if (currentView === 'products' && selectedSupplierId) {
            matchesSupplier = product.supplierId === selectedSupplierId;
        }

        return matchesSearch && matchesCategory && matchesSupplier;
    }) : []; // Si 'products' no es un array o es null/undefined, filteredProducts será un array vacío
    console.log('DEBUG: filteredProducts después de aplicar filtros:', filteredProducts);


    const selectedSupplierName = selectedSupplierId
        ? suppliersForNav.find(s => s.id === selectedSupplierId)?.name || 'Desconocido'
        : 'Todos los Productos';

    const selectedCategoryName = selectedCategoryNav || 'Todos';

    // Filtra los productos que necesitan ser ordenados (cantidad_solicitada > 0)
    // *** Asegura que 'products' sea un array antes de intentar filtrar ***
    // Añadido console.log para productsToOrder
    const productsToOrder = products && Array.isArray(products) ? products.filter(product => product.cantidad_solicitada > 0) : [];
    console.log('DEBUG: productsToOrder:', productsToOrder);


    // Lógica: Productos pendientes de compra para la categoría "Bar"
    // *** Asegura que 'productsToOrder' sea un array antes de intentar filtrar ***
    // Añadido console.log para productsToOrderByCategory
    const productsToOrderByCategory = productsToOrder && Array.isArray(productsToOrder) ? productsToOrder.filter(product =>
        product.category === 'Bar' // Siempre filtrar por 'Bar'
    ) : [];
    console.log('DEBUG: productsToOrderByCategory (para Pendientes Bar):', productsToOrderByCategory);


    // --- Renderizado del Componente ---
    return (
        <div className="App">
            <header className="App-header">
                <h1>Inventario Restaurante</h1>
            </header>

            {/* Mensajes de error y éxito */}
            {error && <p className="error-message">{error}</p>}
            {message && <p className="success-message">{message}</p>}

            {/* Botones de Temporada Alta/Baja */}
            <div className="button-group-top">
                <button
                    onClick={handleActivateHighSeason}
                    className="seasonal-button high-season-button"
                    disabled={loading}
                >
                    Activar Temporada Alta (+30% Stock Mínimo)
                </button>
                <button
                    onClick={handleDeactivateHighSeason}
                    className="seasonal-button low-season-button"
                    disabled={loading}
                >
                    Desactivar Temporada Alta (Volver a Stock Base)
                </button>
            </div>

            {/* Botón de Imprimir/Guardar PDF */}
            <div className="print-button-container">
                <button
                    onClick={handlePrint}
                    className="print-button"
                >
                    Imprimir / Guardar PDF
                </button>
            </div>

            {/* Barra de Navegación Principal */}
            <nav className="main-nav">
                {/* Botón "Todos los Productos" */}
                <button
                    className={currentView === 'products' && !selectedSupplierId && !selectedCategoryNav && !showCategoryOrders ? 'nav-button active' : 'nav-button'}
                    onClick={() => {
                        console.log('NAV: Clic en "Todos los Productos".');
                        setCurrentView('products');
                        setShowProductForm(false);
                        setProductToEdit(null);
                        setSelectedSupplierId(null);
                        setSelectedCategoryNav(null); // Deseleccionar cualquier categoría
                        setSearchTerm('');
                        setShowCategoryOrders(false);
                        setEditingCell(null); // Limpiar edición de celda
                        setTempCellValue(''); // Limpiar valor temporal
                    }}
                >
                    Todos los Productos
                </button>

                {/* Botones de Categoría (Bar) y sus Pendientes */}
                <div className="category-group">
                    <button
                        className={currentView === 'category_view' && selectedCategoryNav === 'Bar' && !showCategoryOrders ? 'nav-button active' : 'nav-button'}
                        onClick={() => {
                            console.log('NAV: Clic en "Bar (Inventario)".');
                            setCurrentView('category_view');
                            setShowProductForm(false);
                            setProductToEdit(null);
                            setSelectedSupplierId(null);
                            setSelectedCategoryNav('Bar'); // Seleccionar 'Bar'
                            setSearchTerm('');
                            setShowCategoryOrders(false);
                            setEditingCell(null);
                            setTempCellValue('');
                        }}
                    >
                        Bar (Inventario)
                    </button>
                    <button
                        className={currentView === 'category_view' && selectedCategoryNav === 'Bar' && showCategoryOrders ? 'nav-button sub-category-button active' : 'nav-button sub-category-button'}
                        onClick={() => {
                            console.log('NAV: Clic en "Pendientes Bar".');
                            setCurrentView('category_view'); // Se mantiene en vista de categoría
                            setShowCategoryOrders(true); // Activa la vista de órdenes por categoría
                            setSelectedCategoryNav('Bar'); // Asegurar que Bar está seleccionado
                            setSearchTerm(''); // Limpia la búsqueda
                            setShowProductForm(false); // Asegurarse de que el formulario de producto no esté abierto
                            setProductToEdit(null);
                            setEditingCell(null);
                            setTempCellValue('');
                        }}
                    >
                        Pendientes Bar
                    </button>
                </div>

                {/* Botón "Productos Pendientes de Compra" (Todos) */}
                <button
                    className={currentView === 'products_to_order' ? 'nav-button active' : 'nav-button'}
                    onClick={() => {
                        console.log('NAV: Clic en "Pendientes de Compra (Todos)".');
                        setCurrentView('products_to_order');
                        setShowProductForm(false);
                        setProductToEdit(null);
                        setSelectedSupplierId(null);
                        setSelectedCategoryNav(null);
                        setSearchTerm('');
                        setShowCategoryOrders(false);
                        setEditingCell(null);
                        setTempCellValue('');
                    }}
                >
                    Pendientes de Compra (Todos)
                </button>

                {/* Botón "Historial de Movimientos" */}
                <button
                    className={currentView === 'history' ? 'nav-button active' : 'nav-button'}
                    onClick={() => {
                        console.log('NAV: Clic en "Historial de Movimientos".');
                        setCurrentView('history');
                        setShowProductForm(false);
                        setProductToEdit(null);
                        setSelectedSupplierId(null);
                        setSelectedCategoryNav(null);
                        setSearchTerm('');
                        setShowCategoryOrders(false);
                        setEditingCell(null);
                        setTempCellValue('');
                    }}
                >
                    Historial de Movimientos
                </button>

                {/* Botón para la "Sección del Bar (Nueva)" */}
                <button
                    className={currentView === 'bar_section' ? 'nav-button active' : 'nav-button'}
                    onClick={() => {
                        console.log('NAV: Clic en "Sección del Bar (Nueva)".');
                        setCurrentView('bar_section'); // Establece la nueva vista para el componente BarSection
                        setShowProductForm(false);
                        setProductToEdit(null);
                        setSelectedSupplierId(null); // Limpiar proveedor seleccionado global
                        setSelectedCategoryNav(null); // Limpiar categoría seleccionada global
                        setSearchTerm('');
                        setShowCategoryOrders(false);
                        setEditingCell(null);
                        setTempCellValue('');
                    }}
                >
                    Sección del Bar (Nueva)
                </button>

                {/* Botones de Proveedores Dinámicos */}
                {suppliersNavLoading ? (
                    <span className="nav-loading">Cargando proveedores...</span>
                ) : suppliersNavError ? (
                    <span className="nav-error">Error al cargar proveedores.</span>
                ) : (
                    // Asegúrate de que suppliersForNav sea un array antes de mapear
                    Array.isArray(suppliersForNav) && suppliersForNav
                        .filter(supplier =>
                            currentView !== 'bar_section'
                        )
                        .map(supplier => (
                            <button
                                key={supplier.id}
                                className={currentView === 'products' && selectedSupplierId === supplier.id ? 'nav-button active' : 'nav-button'}
                                onClick={() => {
                                    console.log('NAV: Clic en proveedor:', supplier.name);
                                    setCurrentView('products');
                                    setShowProductForm(false);
                                    setProductToEdit(null);
                                    setSelectedSupplierId(supplier.id);
                                    setSelectedCategoryNav(null);
                                    setSearchTerm('');
                                    setShowCategoryOrders(false);
                                    setEditingCell(null);
                                    setTempCellValue('');
                                }}
                            >
                                {supplier.name}
                            </button>
                        ))
                )}

                {/* Botón "Gestión de Proveedores" */}
                <button
                    className={currentView === 'suppliers' ? 'nav-button active' : 'nav-button'}
                    onClick={() => {
                        console.log('NAV: Clic en "Gestión de Proveedores".');
                        setCurrentView('suppliers');
                        setShowProductForm(false);
                        setProductToEdit(null);
                        setSelectedSupplierId(null);
                        setSelectedCategoryNav(null);
                        setSearchTerm('');
                        setShowCategoryOrders(false);
                        setEditingCell(null);
                        setTempCellValue('');
                    }}
                >
                    Gestión de Proveedores
                </button>
            </nav>

            {/* Botón "Nuevo Producto" - Siempre visible */}
            <button
                onClick={() => {
                    console.log('UI: Clic en "Nuevo Producto". Abriendo formulario.');
                    setShowProductForm(true);
                    setProductToEdit(null);
                    setSelectedCategoryNav(null); // <--- ¡Añade esta línea aquí!
                    // Opcional: También podrías querer resetear otros estados relacionados con filtros
                    setSelectedSupplierId(null);
                    setSearchTerm('');
                    setCurrentView('products'); // Asegura que la vista principal sea la de productos
                    setShowCategoryOrders(false);
                    setEditingCell(null);
                    setTempCellValue('');
                }}
                className="new-product-button"
            >
                Nuevo Producto
            </button>

            {/* Renderizado Condicional de Vistas y Componentes */}
            {showProductForm && (
                <ProductForm
                    onProductAdded={handleProductAdded}
                    productToEdit={productToEdit}
                    onProductUpdated={handleProductUpdated}
                    onCancelEdit={handleCancelProductEdit}
                    API_BASE_URL={API_BASE_URL}
                    // ¡¡¡FALTA ESTA LÍNEA!!!
                    categories={categories}
                    // ¡¡¡Y POSIBLEMENTE ESTA OTRA!!!
                    defaultCategory={selectedCategoryNav}
                />
            )}

            {/* Vista de Productos y sus Filtros */}
            {currentView === 'products' && !showProductForm && (
                <div className="product-list-container">
                    <h2>{selectedSupplierId ? `Productos de ${selectedSupplierName}` : 'Todos los Productos'}</h2>
                    <input
                        type="text"
                        placeholder="Buscar por referencia o descripción..."
                        value={searchTerm}
                        onChange={(e) => {
                            console.log('UI: Cambio en la barra de búsqueda:', e.target.value);
                            setSearchTerm(e.target.value);
                        }}
                        className="search-input"
                    />
                    {loading ? (
                        <p className="loading-message">Cargando productos...</p>
                    ) : filteredProducts.length === 0 ? (
                        <p className="no-products-message">No se encontraron productos que coincidan con los criterios de búsqueda/filtro.</p>
                    ) : (
                        <div className="table-responsive">
                            <table className="products-table">
                                <thead>
                                    <tr>
                                        <th>Referencia</th>
                                        <th>Descripción</th>
                                        <th>Unidad</th>
                                        <th>Presentación</th>
                                        <th>Categoría</th>
                                        <th>Stock Mínimo Base</th>
                                        <th>Stock Mínimo</th>
                                        <th>Stock Máximo</th>
                                        <th>Inventario Actual</th>
                                        <th>Cantidad Solicitada</th>
                                        <th>Proveedor</th>
                                        <th className="action-column">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredProducts.map(product => (
                                        <tr key={product.id} className={product.inventario_actual <= product.stock_minimo ? 'low-stock' : ''}>
                                            <td>{product.referencia_articulo}</td>
                                            <td>{product.descripcion}</td>
                                            <td>{product.unidad_medida}</td>
                                            <td>{product.presentacion}</td>
                                            <td>{product.category}</td>
                                            {/* Celdas editables */}
                                            <td onDoubleClick={() => handleDoubleClick(product.id, 'stock_minimo_base', product.stock_minimo_base)}>
                                                {editingCell && editingCell.productId === product.id && editingCell.fieldName === 'stock_minimo_base' ? (
                                                    <input
                                                        type="number"
                                                        value={tempCellValue}
                                                        onChange={handleChange}
                                                        onBlur={() => handleBlur(product.id, 'stock_minimo_base')}
                                                        onKeyDown={(e) => handleKeyDown(e, product.id, 'stock_minimo_base')}
                                                        autoFocus
                                                    />
                                                ) : (
                                                    product.stock_minimo_base
                                                )}
                                            </td>
                                            <td onDoubleClick={() => handleDoubleClick(product.id, 'stock_minimo', product.stock_minimo)}>
                                                {editingCell && editingCell.productId === product.id && editingCell.fieldName === 'stock_minimo' ? (
                                                    <input
                                                        type="number"
                                                        value={tempCellValue}
                                                        onChange={handleChange}
                                                        onBlur={() => handleBlur(product.id, 'stock_minimo')}
                                                        onKeyDown={(e) => handleKeyDown(e, product.id, 'stock_minimo')}
                                                        autoFocus
                                                    />
                                                ) : (
                                                    product.stock_minimo
                                                )}
                                            </td>
                                            <td>{product.stock_maximo}</td>
                                            <td onDoubleClick={() => handleDoubleClick(product.id, 'inventario_actual', product.inventario_actual)}>
                                                {editingCell && editingCell.productId === product.id && editingCell.fieldName === 'inventario_actual' ? (
                                                    <input
                                                        type="number"
                                                        value={tempCellValue}
                                                        onChange={handleChange}
                                                        onBlur={() => handleBlur(product.id, 'inventario_actual')}
                                                        onKeyDown={(e) => handleKeyDown(e, product.id, 'inventario_actual')}
                                                        autoFocus
                                                    />
                                                ) : (
                                                    product.inventario_actual
                                                )}
                                            </td>
                                            <td>{product.cantidad_solicitada}</td>
                                            <td>{product.Supplier ? product.Supplier.name : 'N/A'}</td>
                                            <td className="action-buttons">
                                                <button onClick={() => handleEditProduct(product)} className="edit-button">Editar</button>
                                                <button onClick={() => handleDeleteProduct(product.id)} className="delete-button">Eliminar</button>
                                                <button onClick={() => openBajaModal(product)} className="baja-button">Baja</button>
                                                <button onClick={() => openDanadoModal(product)} className="danado-button">Dañado</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Vista de Categoría (Bar) */}
            {currentView === 'category_view' && !showProductForm && selectedCategoryNav === 'Bar' && (
                <div className="category-view-container">
                    {/* Alternar entre "Bar (Inventario)" y "Pendientes Bar" */}
                    <h2>{showCategoryOrders ? 'Productos Pendientes de Compra (Bar)' : `Inventario - ${selectedCategoryName}`}</h2>

                    {showCategoryOrders ? (
                        // Tabla de Pendientes Bar
                        loading ? (
                            <p className="loading-message">Cargando productos pendientes...</p>
                        ) : productsToOrderByCategory.length === 0 ? (
                            <p className="no-products-message">No hay productos pendientes de compra para la categoría "Bar".</p>
                        ) : (
                            <div className="table-responsive">
                                <table className="products-table">
                                    <thead>
                                        <tr>
                                            <th>Referencia</th>
                                            <th>Descripción</th>
                                            <th>Unidad</th>
                                            <th>Presentación</th>
                                            <th>Stock Mínimo</th>
                                            <th>Inventario Actual</th>
                                            <th>Cantidad Solicitada</th>
                                            <th>Proveedor</th>
                                            <th className="action-column">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {productsToOrderByCategory.map(product => (
                                            <tr key={product.id}>
                                                <td>{product.referencia_articulo}</td>
                                                <td>{product.descripcion}</td>
                                                <td>{product.unidad_medida}</td>
                                                <td>{product.presentacion}</td>
                                                <td>{product.stock_minimo}</td>
                                                <td>{product.inventario_actual}</td>
                                                <td>{product.cantidad_solicitada}</td>
                                                <td>{product.Supplier ? product.Supplier.name : 'N/A'}</td>
                                                <td className="action-buttons">
                                                    <button onClick={() => handleEditProduct(product)} className="edit-button">Editar</button>
                                                    <button onClick={() => handleDeleteProduct(product.id)} className="delete-button">Eliminar</button>
                                                    <button onClick={() => openBajaModal(product)} className="baja-button">Baja</button>
                                                    <button onClick={() => openDanadoModal(product)} className="danado-button">Dañado</button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )
                    ) : (
                        // Tabla de Inventario Bar
                        loading ? (
                            <p className="loading-message">Cargando productos...</p>
                        ) : filteredProducts.length === 0 ? (
                            <p className="no-products-message">No se encontraron productos para la categoría "Bar".</p>
                        ) : (
                            <div className="table-responsive">
                                <table className="products-table">
                                    <thead>
                                        <tr>
                                            <th>Referencia</th>
                                            <th>Descripción</th>
                                            <th>Unidad</th>
                                            <th>Presentación</th>
                                            <th>Stock Mínimo Base</th>
                                            <th>Stock Mínimo</th>
                                            <th>Stock Máximo</th>
                                            <th>Inventario Actual</th>
                                            <th>Cantidad Solicitada</th>
                                            <th>Proveedor</th>
                                            <th className="action-column">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredProducts.map(product => (
                                            <tr key={product.id} className={product.inventario_actual <= product.stock_minimo ? 'low-stock' : ''}>
                                                <td>{product.referencia_articulo}</td>
                                                <td>{product.descripcion}</td>
                                                <td>{product.unidad_medida}</td>
                                                <td>{product.presentacion}</td>
                                                {/* Celdas editables */}
                                                <td onDoubleClick={() => handleDoubleClick(product.id, 'stock_minimo_base', product.stock_minimo_base)}>
                                                    {editingCell && editingCell.productId === product.id && editingCell.fieldName === 'stock_minimo_base' ? (
                                                        <input
                                                            type="number"
                                                            value={tempCellValue}
                                                            onChange={handleChange}
                                                            onBlur={() => handleBlur(product.id, 'stock_minimo_base')}
                                                            onKeyDown={(e) => handleKeyDown(e, product.id, 'stock_minimo_base')}
                                                            autoFocus
                                                        />
                                                    ) : (
                                                        product.stock_minimo_base
                                                    )}
                                                </td>
                                                <td onDoubleClick={() => handleDoubleClick(product.id, 'stock_minimo', product.stock_minimo)}>
                                                    {editingCell && editingCell.productId === product.id && editingCell.fieldName === 'stock_minimo' ? (
                                                        <input
                                                            type="number"
                                                            value={tempCellValue}
                                                            onChange={handleChange}
                                                            onBlur={() => handleBlur(product.id, 'stock_minimo')}
                                                            onKeyDown={(e) => handleKeyDown(e, product.id, 'stock_minimo')}
                                                            autoFocus
                                                        />
                                                    ) : (
                                                        product.stock_minimo
                                                    )}
                                                </td>
                                                <td>{product.stock_maximo}</td>
                                                <td onDoubleClick={() => handleDoubleClick(product.id, 'inventario_actual', product.inventario_actual)}>
                                                    {editingCell && editingCell.productId === product.id && editingCell.fieldName === 'inventario_actual' ? (
                                                        <input
                                                            type="number"
                                                            value={tempCellValue}
                                                            onChange={handleChange}
                                                            onBlur={() => handleBlur(product.id, 'inventario_actual')}
                                                            onKeyDown={(e) => handleKeyDown(e, product.id, 'inventario_actual')}
                                                            autoFocus
                                                        />
                                                    ) : (
                                                        product.inventario_actual
                                                    )}
                                                </td>
                                                <td>{product.cantidad_solicitada}</td>
                                                <td>{product.Supplier ? product.Supplier.name : 'N/A'}</td>
                                                <td className="action-buttons">
                                                    <button onClick={() => handleEditProduct(product)} className="edit-button">Editar</button>
                                                    <button onClick={() => handleDeleteProduct(product.id)} className="delete-button">Eliminar</button>
                                                    <button onClick={() => openBajaModal(product)} className="baja-button">Baja</button>
                                                    <button onClick={() => openDanadoModal(product)} className="danado-button">Dañado</button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )
                    )}
                </div>
            )}

            {/* Vista de Productos Pendientes de Compra (Todos) */}
            {currentView === 'products_to_order' && !showProductForm && (
                <div className="products-to-order-container">
                    <h2>Productos Pendientes de Compra (Todos)</h2>
                    {loading ? (
                        <p className="loading-message">Cargando productos pendientes...</p>
                    ) : productsToOrder.length === 0 ? (
                        <p className="no-products-message">No hay productos con cantidad solicitada mayor a 0.</p>
                    ) : (
                        <div className="table-responsive">
                            <table className="products-table">
                                <thead>
                                    <tr>
                                        <th>Referencia</th>
                                        <th>Descripción</th>
                                        <th>Unidad</th>
                                        <th>Presentación</th>
                                        <th>Categoría</th>
                                        <th>Stock Mínimo</th>
                                        <th>Inventario Actual</th>
                                        <th>Cantidad Solicitada</th>
                                        <th>Proveedor</th>
                                        <th className="action-column">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {productsToOrder.map(product => (
                                        <tr key={product.id}>
                                            <td>{product.referencia_articulo}</td>
                                            <td>{product.descripcion}</td>
                                            <td>{product.unidad_medida}</td>
                                            <td>{product.presentacion}</td>
                                            <td>{product.category}</td>
                                            <td>{product.stock_minimo}</td>
                                            <td>{product.inventario_actual}</td>
                                            <td>{product.cantidad_solicitada}</td>
                                            <td>{product.Supplier ? product.Supplier.name : 'N/A'}</td>
                                            <td className="action-buttons">
                                                <button onClick={() => handleEditProduct(product)} className="edit-button">Editar</button>
                                                <button onClick={() => openBajaModal(product)} className="baja-button">Baja</button>
                                                <button onClick={() => openDanadoModal(product)} className="danado-button">Dañado</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Vista de Historial de Movimientos */}
            {currentView === 'history' && !showProductForm && (
                <InventoryHistory API_BASE_URL={API_BASE_URL} />
            )}

            {/* Vista de Gestión de Proveedores */}
            {currentView === 'suppliers' && !showProductForm && (
                <SupplierList API_BASE_URL={API_BASE_URL} fetchSuppliersForNav={fetchSuppliersForNav} />
            )}

            {/* NUEVO: Vista de Sección del Bar */}
            {currentView === 'bar_section' && !showProductForm && (
                <BarSection API_BASE_URL={API_BASE_URL} />
            )}

            {/* Modales de Baja y Dañado */}
            {showBajaModal && selectedProductForAction && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h2>Registrar Baja de "{selectedProductForAction.descripcion}"</h2>
                        <div className="modal-content">
                            <label htmlFor="baja-quantity">Cantidad:</label>
                            <input
                                id="baja-quantity"
                                type="number"
                                value={actionQuantity}
                                onChange={(e) => setActionQuantity(e.target.value)}
                                min="1"
                                max={selectedProductForAction.inventario_actual}
                                required
                            />
                            <label htmlFor="baja-description">Descripción (opcional):</label>
                            <textarea
                                id="baja-description"
                                value={actionDescription}
                                onChange={(e) => setActionDescription(e.target.value)}
                                rows="3"
                                placeholder="Ej: Pérdida, uso interno, etc."
                            ></textarea>
                            <div className="modal-actions">
                                <button onClick={submitBaja} className="confirm-button">Confirmar Baja</button>
                                <button onClick={closeBajaModal} className="cancel-button">Cancelar</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showDanadoModal && selectedProductForAction && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h2>Marcar "{selectedProductForAction.descripcion}" como Dañado</h2>
                        <div className="modal-content">
                            <label htmlFor="danado-quantity">Cantidad:</label>
                            <input
                                id="danado-quantity"
                                type="number"
                                value={actionQuantity}
                                onChange={(e) => setActionQuantity(e.target.value)}
                                min="1"
                                max={selectedProductForAction.inventario_actual}
                                required
                            />
                            <label htmlFor="danado-description">Descripción (obligatorio):</label>
                            <textarea
                                id="danado-description"
                                value={actionDescription}
                                onChange={(e) => setActionDescription(e.target.value)}
                                rows="3"
                                placeholder="Ej: Roto, caducado, defectuoso, etc."
                                required
                            ></textarea>
                            <div className="modal-actions">
                                <button onClick={submitDanado} className="confirm-button">Confirmar Dañado</button>
                                <button onClick={closeDanadoModal} className="cancel-button">Cancelar</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default App;