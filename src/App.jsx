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

    // MODIFICACIÓN CLAVE: Solo la categoría "Bar"
    // ¡Importante! Aquí solo tienes 'Bar'. Si en el futuro añades más categorías, esta lista crecerá.
    const categories = [
        { name: 'Bar', value: 'Bar' },
    ];

    // --- Funciones de Fetch de Datos ---

    const fetchProducts = useCallback(async (currentSearchTerm = '', categoryFilter = null, supplierFilter = null) => {
        try {
            setLoading(true);
            const params = { search: currentSearchTerm };
            if (categoryFilter) {
                params.category = categoryFilter;
            }
            if (supplierFilter) {
                params.supplierId = supplierFilter;
            }
            const response = await axios.get(`${API_BASE_URL}/api/products`, {
                params: params
            });

            // *** AJUSTE CLAVE 1: Validar que response.data sea un array ***
            if (Array.isArray(response.data)) {
                setProducts(response.data);
                setError(null);
            } else {
                console.error("La respuesta de /api/products no es un array. Se recibió:", response.data);
                setProducts([]); // Asegura que 'products' sea un array vacío
                setError("Error: El formato de los datos de productos es inesperado.");
            }
        } catch (err) {
            console.error("Error al obtener los productos:", err.response ? err.response.data : err.message);
            setError("No se pudieron cargar los productos. Asegúrate de que el backend esté corriendo y devuelva un array de productos.");
            setProducts([]); // *** AJUSTE CLAVE 2: Asegura que 'products' sea un array vacío en caso de error ***
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL]);

    const fetchSuppliersForNav = useCallback(async () => {
        try {
            setSuppliersNavLoading(true);
            const response = await axios.get(`${API_BASE_URL}/api/suppliers`);
            // Asegúrate también de que los proveedores son un array
            if (Array.isArray(response.data)) {
                setSuppliersForNav(response.data);
                setSuppliersNavError(null);
            } else {
                console.error("La respuesta de /api/suppliers no es un array. Se recibió:", response.data);
                setSuppliersForNav([]);
                setSuppliersNavError("Error: Formato de datos de proveedores inesperado.");
            }
        } catch (err) {
            console.error("Error al obtener proveedores para la navegación:", err.response ? err.response.data : err.message);
            setSuppliersNavError("No se pudieron cargar los proveedores para la navegación.");
            setSuppliersForNav([]); // Asegura un array vacío en caso de error
        } finally {
            setSuppliersNavLoading(false);
        }
    }, [API_BASE_URL]);

    // --- Efectos (useEffect) ---

    useEffect(() => {
        fetchSuppliersForNav();
    }, [fetchSuppliersForNav]);

    useEffect(() => {
        let categoryToFetch = null;
        let supplierToFetch = null;

        if (currentView === 'history' || currentView === 'suppliers' || currentView === 'bar_section') {
            return;
        }

        if (currentView === 'products') {
            supplierToFetch = selectedSupplierId;
            categoryToFetch = null;
        } else if (currentView === 'category_view' && selectedCategoryNav) {
            categoryToFetch = selectedCategoryNav;
            supplierToFetch = null;
        } else if (currentView === 'products_to_order') {
            categoryToFetch = null;
            supplierToFetch = null;
        }

        if (!showCategoryOrders) {
            fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
        }

    }, [currentView, selectedSupplierId, selectedCategoryNav, searchTerm, fetchProducts, showCategoryOrders]);

    // --- Manejadores de Eventos y Lógica de Negocio ---

    const handleProductAdded = () => {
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
        if (window.confirm('¿Estás seguro de que quieres eliminar este producto?')) {
            try {
                await axios.delete(`${API_BASE_URL}/api/products/${productId}`);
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
                console.error("Error al eliminar el producto:", err.response ? err.response.data : err.message);
                setError('Error al eliminar el producto.');
            } finally {
                setTimeout(() => { setMessage(''); setError(''); }, 5000);
            }
        }
    };

    const handleEditProduct = (product) => {
        setProductToEdit(product);
        setShowProductForm(true);
        setEditingCell(null);
    };

    const handleCancelProductEdit = () => {
        setProductToEdit(null);
        setShowProductForm(false);
    };

    const editableFields = ['stock_minimo', 'inventario_actual'];

    const handleDoubleClick = (productId, fieldName, currentValue) => {
        if (editableFields.includes(fieldName)) {
            setEditingCell({ productId, fieldName });
            setTempCellValue(currentValue);
        }
    };

    const handleChange = (e) => {
        setTempCellValue(e.target.value);
    };

    const handleSaveInlineEdit = async (productId, fieldName, newValue) => {
        try {
            const parsedValue = parseInt(newValue);
            if (isNaN(parsedValue)) {
                alert('Por favor, ingresa un número válido.');
                setEditingCell(null); // Resetear aquí si el valor no es válido
                return;
            }

            const productToUpdate = products.find(p => p.id === productId);
            if (!productToUpdate) {
                throw new Error('Producto no encontrado para actualización en línea.');
            }

            let updateData = { ...productToUpdate, [fieldName]: parsedValue };
            if (fieldName === 'stock_minimo') {
                updateData.stock_maximo = Math.ceil(parsedValue * 1.30);
                updateData.cantidad_solicitada = Math.max(0, updateData.stock_maximo - updateData.inventario_actual);
            } else if (fieldName === 'inventario_actual') {
                updateData.cantidad_solicitada = Math.max(0, updateData.stock_maximo - parsedValue);
            }
            delete updateData.Supplier;

            await axios.put(`${API_BASE_URL}/api/products/${productId}`, updateData);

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
            console.error("Error al actualizar el producto en línea:", err.response ? err.response.data : err.message);
            setError('Error al guardar el cambio. Verifica que el valor sea válido y el backend esté funcionando.');
            let categoryToFetch = null;
            let supplierToFetch = null;
            if (currentView === 'category_view' && selectedCategoryNav) {
                categoryToFetch = selectedCategoryNav;
            } else if (currentView === 'products' && selectedSupplierId) {
                supplierToFetch = selectedSupplierId;
            }
            await fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
            setEditingCell(null);
        } finally {
            setTimeout(() => {
                setMessage('');
                setError('');
            }, 5000);
        }
    };

    const handleBlur = (productId, fieldName) => {
        handleSaveInlineEdit(productId, fieldName, tempCellValue);
    };

    const handleKeyDown = (e, productId, fieldName) => {
        if (e.key === 'Enter') {
            e.target.blur();
        } else if (e.key === 'Escape') {
            setEditingCell(null);
            setTempCellValue(products.find(p => p.id === productId)?.[fieldName] || '');
        }
    };

    const handleActivateHighSeason = async () => {
        if (window.confirm('¿Estás seguro de que quieres activar la temporada alta (aumentar Stock Mínimo en 30% para todos los productos)? Esto también ajustará el Stock Máximo y la Cantidad Solicitada.')) {
            try {
                setLoading(true);
                await axios.post(`${API_BASE_URL}/api/products/activate-high-season`);
                setMessage('¡Temporada alta activada y productos ajustados!');
                let categoryToFetch = null;
                let supplierToFetch = null;
                if (currentView === 'category_view' && selectedCategoryNav) {
                    categoryToFetch = selectedCategoryNav;
                } else if (currentView === 'products') {
                    supplierToFetch = selectedSupplierId;
                }
                fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
            } catch (err) {
                console.error("Error al activar temporada alta:", err.response ? err.response.data : err.message);
                setError('Error al activar la temporada alta.');
            } finally {
                setLoading(false);
                setTimeout(() => { setMessage(''); setError(''); }, 5000);
            }
        }
    };

    const handleDeactivateHighSeason = async () => {
        if (window.confirm('¿Estás seguro de que quieres desactivar la temporada alta (restaurar Stock Mínimo a valores base para todos los productos)? Esto también ajustará el Stock Máximo y la Cantidad Solicitada.')) {
            try {
                setLoading(true);
                await axios.post(`${API_BASE_URL}/api/products/deactivate-high-season`);
                setMessage('¡Temporada alta desactivada y productos restaurados!');
                let categoryToFetch = null;
                let supplierToFetch = null;
                if (currentView === 'category_view' && selectedCategoryNav) {
                    categoryToFetch = selectedCategoryNav;
                } else if (currentView === 'products') {
                    supplierToFetch = selectedSupplierId;
                }
                fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
            } catch (err) {
                console.error("Error al desactivar temporada alta:", err.response ? err.response.data : err.message);
                setError('Error al desactivar la temporada alta.');
            } finally {
                setLoading(false);
                setTimeout(() => { setMessage(''); setError(''); }, 5000);
            }
        }
    };

    const handlePrint = () => {
        window.print();
    };

    const openBajaModal = (product) => {
        setSelectedProductForAction(product);
        setActionQuantity('');
        setActionDescription('');
        setShowBajaModal(true);
    };

    const closeBajaModal = () => {
        setShowBajaModal(false);
        setSelectedProductForAction(null);
    };

    const submitBaja = async () => {
        if (!selectedProductForAction || !actionQuantity) {
            alert('Por favor, ingresa una cantidad válida.');
            return;
        }
        const quantity = parseInt(actionQuantity);
        if (isNaN(quantity) || quantity <= 0) {
            alert('La cantidad debe ser un número positivo.');
            return;
        }
        if (quantity > selectedProductForAction.inventario_actual) {
            alert('La cantidad a dar de baja no puede ser mayor que el inventario actual.');
            return;
        }

        try {
            setLoading(true);
            await axios.post(`${API_BASE_URL}/api/products/${selectedProductForAction.id}/baja`, {
                quantity,
                description: actionDescription,
            });
            setMessage(`¡${quantity} unidades de "${selectedProductForAction.descripcion}" dadas de baja exitosamente!`);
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
            console.error("Error al dar de baja el producto:", err.response ? err.response.data : err.message);
            setError(`Error al dar de baja: ${err.response?.data?.error || err.message}`);
        } finally {
            setLoading(false);
            setTimeout(() => { setMessage(''); setError(''); }, 5000);
        }
    };

    const openDanadoModal = (product) => {
        setSelectedProductForAction(product);
        setActionQuantity('');
        setActionDescription('');
        setShowDanadoModal(true);
    };

    const closeDanadoModal = () => {
        setShowDanadoModal(false);
        setSelectedProductForAction(null);
    };

    const submitDanado = async () => {
        if (!selectedProductForAction || !actionQuantity) {
            alert('Por favor, ingresa una cantidad válida.');
            return;
        }
        const quantity = parseInt(actionQuantity);
        if (isNaN(quantity) || quantity <= 0) {
            alert('La cantidad debe ser un número positivo.');
            return;
        }
        if (quantity > selectedProductForAction.inventario_actual) {
            alert('La cantidad de productos dañados no puede ser mayor que el inventario actual.');
            return;
        }

        try {
            setLoading(true);
            await axios.post(`${API_BASE_URL}/api/products/${selectedProductForAction.id}/danado`, {
                quantity,
                description: actionDescription,
            });
            setMessage(`¡${quantity} unidades de "${selectedProductForAction.descripcion}" marcadas como dañadas y dadas de baja!`);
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
            console.error("Error al marcar producto como dañado:", err.response ? err.response.data : err.message);
            setError(`Error al marcar como dañado: ${err.response?.data?.error || err.message}`);
        } finally {
            setLoading(false);
            setTimeout(() => { setMessage(''); setError(''); }, 5000);
        }
    };

    // Lógica de filtrado de productos para mostrar en la tabla principal
    // *** AJUSTE CLAVE 3: Asegura que 'products' sea un array antes de intentar filtrar ***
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

    const selectedSupplierName = selectedSupplierId
        ? suppliersForNav.find(s => s.id === selectedSupplierId)?.name || 'Desconocido'
        : 'Todos los Productos';

    const selectedCategoryName = selectedCategoryNav || 'Todos';

    // Filtra los productos que necesitan ser ordenados (cantidad_solicitada > 0)
    // *** Asegura que 'products' sea un array antes de intentar filtrar ***
    const productsToOrder = products && Array.isArray(products) ? products.filter(product => product.cantidad_solicitada > 0) : [];

    // Lógica: Productos pendientes de compra para la categoría "Bar"
    // *** Asegura que 'productsToOrder' sea un array antes de intentar filtrar ***
    const productsToOrderByCategory = productsToOrder && Array.isArray(productsToOrder) ? productsToOrder.filter(product =>
        product.category === 'Bar' // Siempre filtrar por 'Bar'
    ) : [];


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
                        setCurrentView('products');
                        setShowProductForm(false);
                        setProductToEdit(null);
                        setSelectedSupplierId(null);
                        setSelectedCategoryNav(null); // Deseleccionar cualquier categoría
                        setSearchTerm('');
                        setShowCategoryOrders(false);
                    }}
                >
                    Todos los Productos
                </button>

                {/* Botones de Categoría (Bar) y sus Pendientes */}
                <div className="category-group">
                    <button
                        className={currentView === 'category_view' && selectedCategoryNav === 'Bar' && !showCategoryOrders ? 'nav-button active' : 'nav-button'}
                        onClick={() => {
                            setCurrentView('category_view');
                            setShowProductForm(false);
                            setProductToEdit(null);
                            setSelectedSupplierId(null);
                            setSelectedCategoryNav('Bar'); // Seleccionar 'Bar'
                            setSearchTerm('');
                            setShowCategoryOrders(false);
                        }}
                    >
                        Bar (Inventario)
                    </button>
                    <button
                        className={currentView === 'category_view' && selectedCategoryNav === 'Bar' && showCategoryOrders ? 'nav-button sub-category-button active' : 'nav-button sub-category-button'}
                        onClick={() => {
                            setCurrentView('category_view'); // Se mantiene en vista de categoría
                            setShowCategoryOrders(true); // Activa la vista de órdenes por categoría
                            setSelectedCategoryNav('Bar'); // Asegurar que Bar está seleccionado
                            setSearchTerm(''); // Limpia la búsqueda
                            setShowProductForm(false); // Asegurarse de que el formulario de producto no esté abierto
                            setProductToEdit(null);
                        }}
                    >
                        Pendientes Bar
                    </button>
                </div>

                {/* Botón "Productos Pendientes de Compra" (Todos) */}
                <button
                    className={currentView === 'products_to_order' ? 'nav-button active' : 'nav-button'}
                    onClick={() => {
                        setCurrentView('products_to_order');
                        setShowProductForm(false);
                        setProductToEdit(null);
                        setSelectedSupplierId(null);
                        setSelectedCategoryNav(null);
                        setSearchTerm('');
                        setShowCategoryOrders(false);
                    }}
                >
                    Pendientes de Compra (Todos)
                </button>

                {/* Botón "Historial de Movimientos" */}
                <button
                    className={currentView === 'history' ? 'nav-button active' : 'nav-button'}
                    onClick={() => {
                        setCurrentView('history');
                        setShowProductForm(false);
                        setProductToEdit(null);
                        setSelectedSupplierId(null);
                        setSelectedCategoryNav(null);
                        setSearchTerm('');
                        setShowCategoryOrders(false);
                    }}
                >
                    Historial de Movimientos
                </button>

                {/* Botón para la "Sección del Bar (Nueva)" */}
                <button
                    className={currentView === 'bar_section' ? 'nav-button active' : 'nav-button'}
                    onClick={() => {
                        setCurrentView('bar_section'); // Establece la nueva vista para el componente BarSection
                        setShowProductForm(false);
                        setProductToEdit(null);
                        setSelectedSupplierId(null); // Limpiar proveedor seleccionado global
                        setSelectedCategoryNav(null); // Limpiar categoría seleccionada global
                        setSearchTerm('');
                        setShowCategoryOrders(false);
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
                    suppliersForNav
                        .filter(supplier =>
                            currentView !== 'bar_section'
                        )
                        .map(supplier => (
                            <button
                                key={supplier.id}
                                className={currentView === 'products' && selectedSupplierId === supplier.id ? 'nav-button active' : 'nav-button'}
                                onClick={() => {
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
                        setCurrentView('suppliers');
                        setShowProductForm(false);
                        setProductToEdit(null);
                        setSelectedSupplierId(null);
                        setSelectedCategoryNav(null);
                        setSearchTerm('');
                        setShowCategoryOrders(false);
                    }}
                >
                    Gestión de Proveedores
                </button>
            </nav>

            {/* Botón "Nuevo Producto" - Siempre visible */}
            <button
                onClick={() => {
                    setShowProductForm(true);
                    setProductToEdit(null);
                }}
                className="new-product-button"
            >
                Nuevo Producto
            </button>

            {/* Renderizado Condicional de Vistas y Componentes */}
            {showProductForm && (
                <ProductForm
                    API_BASE_URL={API_BASE_URL}
                    productToEdit={productToEdit}
                    onProductAdded={handleProductAdded}
                    onProductUpdated={handleProductUpdated}
                    onCancel={handleCancelProductEdit}
                />
            )}

            {/* Vista de Productos y sus Filtros */}
            {currentView === 'products' && !showProductForm && (
                <>
                    <h2>Lista de productos - {selectedSupplierName}</h2>
                    <div className="search-bar-container">
                        <input
                            type="text"
                            placeholder="Buscar por referencia o descripción..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="search-input"
                        />
                    </div>
                    {loading ? (
                        <p>Cargando productos...</p>
                    ) : error ? (
                        <p className="error-message">{error}</p>
                    ) : filteredProducts.length === 0 ? (
                        <p>No se encontraron productos {searchTerm ? `con el término "${searchTerm}"` : ''}{selectedSupplierId ? ` para ${selectedSupplierName}` : ''}.</p>
                    ) : (
                        <table className="inventory-table">
                            <thead>
                                <tr>
                                    <th>Ref. Artículo</th>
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
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredProducts.map((product) => (
                                    <tr key={product.id} className={product.inventario_actual <= product.stock_minimo ? 'low-stock' : ''}>
                                        <td>{product.referencia_articulo}</td>
                                        <td>{product.descripcion}</td>
                                        <td>{product.unidad}</td>
                                        <td>{product.presentacion}</td>
                                        <td>{product.category}</td>
                                        <td>{product.stock_minimo_base}</td>
                                        <td
                                            onDoubleClick={() => handleDoubleClick(product.id, 'stock_minimo', product.stock_minimo)}
                                            className="editable-cell"
                                        >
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
                                        <td
                                            onDoubleClick={() => handleDoubleClick(product.id, 'inventario_actual', product.inventario_actual)}
                                            className="editable-cell"
                                        >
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
                                        <td className={product.cantidad_solicitada > 0 ? 'highlight-requested-quantity' : ''}>
                                            {product.cantidad_solicitada}
                                        </td>
                                        <td>{product.Supplier ? product.Supplier.name : 'N/A'}</td>
                                        <td className="actions-cell">
                                            <button className="action-button edit-button" onClick={() => handleEditProduct(product)}>Editar</button>
                                            <button className="action-button delete-button" onClick={() => handleDeleteProduct(product.id)}>Eliminar</button>
                                            <button className="action-button baja-button" onClick={() => openBajaModal(product)}>Baja</button>
                                            <button className="action-button danado-button" onClick={() => openDanadoModal(product)}>Dañado</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </>
            )}

            {/* Vista de Categoría (Bar) */}
            {currentView === 'category_view' && !showProductForm && !showCategoryOrders && selectedCategoryNav === 'Bar' && (
                <>
                    <h2>Inventario de {selectedCategoryName}</h2>
                    <div className="search-bar-container">
                        <input
                            type="text"
                            placeholder="Buscar por referencia o descripción..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="search-input"
                        />
                    </div>
                    {loading ? (
                        <p>Cargando productos de {selectedCategoryName}...</p>
                    ) : error ? (
                        <p className="error-message">{error}</p>
                    ) : filteredProducts.length === 0 ? (
                        <p>No se encontraron productos de la categoría '{selectedCategoryName}' {searchTerm ? `con el término "${searchTerm}"` : ''}.</p>
                    ) : (
                        <table className="inventory-table">
                            <thead>
                                <tr>
                                    <th>Ref. Artículo</th>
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
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredProducts.map((product) => (
                                    <tr key={product.id} className={product.inventario_actual <= product.stock_minimo ? 'low-stock' : ''}>
                                        <td>{product.referencia_articulo}</td>
                                        <td>{product.descripcion}</td>
                                        <td>{product.unidad}</td>
                                        <td>{product.presentacion}</td>
                                        <td>{product.category}</td>
                                        <td>{product.stock_minimo_base}</td>
                                        <td
                                            onDoubleClick={() => handleDoubleClick(product.id, 'stock_minimo', product.stock_minimo)}
                                            className="editable-cell"
                                        >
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
                                        <td
                                            onDoubleClick={() => handleDoubleClick(product.id, 'inventario_actual', product.inventario_actual)}
                                            className="editable-cell"
                                        >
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
                                        <td className={product.cantidad_solicitada > 0 ? 'highlight-requested-quantity' : ''}>
                                            {product.cantidad_solicitada}
                                        </td>
                                        <td>{product.Supplier ? product.Supplier.name : 'N/A'}</td>
                                        <td className="actions-cell">
                                            <button className="action-button edit-button" onClick={() => handleEditProduct(product)}>Editar</button>
                                            <button className="action-button delete-button" onClick={() => handleDeleteProduct(product.id)}>Eliminar</button>
                                            <button className="action-button baja-button" onClick={() => openBajaModal(product)}>Baja</button>
                                            <button className="action-button danado-button" onClick={() => openDanadoModal(product)}>Dañado</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </>
            )}

            {/* Vista de Productos Pendientes de Compra (Todos) */}
            {currentView === 'products_to_order' && !showProductForm && (
                <>
                    <h2>Productos Pendientes de Compra (Todos)</h2>
                    {loading ? (
                        <p>Cargando productos pendientes...</p>
                    ) : error ? (
                        <p className="error-message">{error}</p>
                    ) : productsToOrder.length === 0 ? (
                        <p>No hay productos pendientes de compra en este momento.</p>
                    ) : (
                        <table className="inventory-table">
                            <thead>
                                <tr>
                                    <th>Ref. Artículo</th>
                                    <th>Descripción</th>
                                    <th>Unidad</th>
                                    <th>Presentación</th>
                                    <th>Stock Mínimo</th>
                                    <th>Stock Máximo</th>
                                    <th>Inventario Actual</th>
                                    <th>Cantidad Solicitada</th>
                                    <th>Proveedor</th>
                                </tr>
                            </thead>
                            <tbody>
                                {productsToOrder.map((product) => (
                                    <tr key={product.id}>
                                        <td>{product.referencia_articulo}</td>
                                        <td>{product.descripcion}</td>
                                        <td>{product.unidad}</td>
                                        <td>{product.presentacion}</td>
                                        <td>{product.stock_minimo}</td>
                                        <td>{product.stock_maximo}</td>
                                        <td>{product.inventario_actual}</td>
                                        <td className="highlight-requested-quantity">
                                            {product.cantidad_solicitada}
                                        </td>
                                        <td>{product.Supplier ? product.Supplier.name : 'N/A'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </>
            )}

            {/* Vista de Productos Pendientes de Compra (Categoría Bar) */}
            {currentView === 'category_view' && showCategoryOrders && selectedCategoryNav === 'Bar' && (
                <>
                    <h2>Productos Pendientes de Compra - Categoría Bar</h2>
                    {loading ? (
                        <p>Cargando productos pendientes de Bar...</p>
                    ) : error ? (
                        <p className="error-message">{error}</p>
                    ) : productsToOrderByCategory.length === 0 ? (
                        <p>No hay productos pendientes de compra para la categoría Bar en este momento.</p>
                    ) : (
                        <table className="inventory-table">
                            <thead>
                                <tr>
                                    <th>Ref. Artículo</th>
                                    <th>Descripción</th>
                                    <th>Unidad</th>
                                    <th>Presentación</th>
                                    <th>Stock Mínimo</th>
                                    <th>Stock Máximo</th>
                                    <th>Inventario Actual</th>
                                    <th>Cantidad Solicitada</th>
                                    <th>Proveedor</th>
                                </tr>
                            </thead>
                            <tbody>
                                {productsToOrderByCategory.map((product) => (
                                    <tr key={product.id}>
                                        <td>{product.referencia_articulo}</td>
                                        <td>{product.descripcion}</td>
                                        <td>{product.unidad}</td>
                                        <td>{product.presentacion}</td>
                                        <td>{product.stock_minimo}</td>
                                        <td>{product.stock_maximo}</td>
                                        <td>{product.inventario_actual}</td>
                                        <td className="highlight-requested-quantity">
                                            {product.cantidad_solicitada}
                                        </td>
                                        <td>{product.Supplier ? product.Supplier.name : 'N/A'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </>
            )}

            {/* Vista de Historial de Movimientos */}
            {currentView === 'history' && !showProductForm && (
                <InventoryHistory API_BASE_URL={API_BASE_URL} />
            )}

            {/* Vista de Gestión de Proveedores */}
            {currentView === 'suppliers' && !showProductForm && (
                <SupplierList API_BASE_URL={API_BASE_URL} />
            )}

            {/* Vista de Sección del Bar (Nueva) */}
            {currentView === 'bar_section' && !showProductForm && (
                <BarSection API_BASE_URL={API_BASE_URL} />
            )}

            {/* Modal de Baja de Producto */}
            {showBajaModal && selectedProductForAction && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>Dar de Baja: {selectedProductForAction.descripcion}</h3>
                        <label htmlFor="baja-quantity">Cantidad:</label>
                        <input
                            id="baja-quantity"
                            type="number"
                            value={actionQuantity}
                            onChange={(e) => setActionQuantity(e.target.value)}
                            min="1"
                            max={selectedProductForAction.inventario_actual}
                        />
                        <label htmlFor="baja-description">Motivo (opcional):</label>
                        <textarea
                            id="baja-description"
                            value={actionDescription}
                            onChange={(e) => setActionDescription(e.target.value)}
                            rows="3"
                        ></textarea>
                        <div className="modal-buttons">
                            <button onClick={submitBaja}>Confirmar Baja</button>
                            <button onClick={closeBajaModal}>Cancelar</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Producto Dañado */}
            {showDanadoModal && selectedProductForAction && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>Marcar Dañado: {selectedProductForAction.descripcion}</h3>
                        <label htmlFor="danado-quantity">Cantidad:</label>
                        <input
                            id="danado-quantity"
                            type="number"
                            value={actionQuantity}
                            onChange={(e) => setActionQuantity(e.target.value)}
                            min="1"
                            max={selectedProductForAction.inventario_actual}
                        />
                        <label htmlFor="danado-description">Descripción del Daño:</label>
                        <textarea
                            id="danado-description"
                            value={actionDescription}
                            onChange={(e) => setActionDescription(e.target.value)}
                            rows="3"
                            required
                        ></textarea>
                        <div className="modal-buttons">
                            <button onClick={submitDanado}>Confirmar Dañado</button>
                            <button onClick={closeDanadoModal}>Cancelar</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default App;