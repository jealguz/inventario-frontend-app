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
      setProducts(response.data);
      // console.log('Productos cargados:', response.data); // Añadido para depuración de IDs
      setError(null);
    } catch (err) {
      console.error("Error al obtener los productos:", err);
      setError("No se pudieron cargar los productos. Asegúrate de que el backend esté corriendo.");
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL]);

  const fetchSuppliersForNav = useCallback(async () => {
    try {
      setSuppliersNavLoading(true);
      // MODIFICADO: Fetch de TODOS los proveedores para que App.js pueda filtrarlos en el frontend
      const response = await axios.get(`${API_BASE_URL}/api/suppliers`);
      setSuppliersForNav(response.data);
      setSuppliersNavError(null);
    } catch (err) {
      console.error("Error al obtener proveedores para la navegación:", err);
      setSuppliersNavError("No se pudieron cargar los proveedores para la navegación.");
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

    // MODIFICADO: Añadir 'bar_section' a las vistas que no necesitan fetchProducts
    // (ya que BarSection tiene su propia lógica de fetch)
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
      // Para 'products_to_order', fetchProducts se usa para obtener todos los productos y luego se filtran localmente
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
        // Ya no es necesario un fetch aquí, solo si el valor era válido.
        // El estado de productos se actualizará al re-renderizar la celda con el valor original.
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

      // --- CAMBIO CLAVE AQUÍ: Asegurarse de que fetchProducts termine antes de resetear editingCell ---
      let categoryToFetch = null;
      let supplierToFetch = null;
      if (currentView === 'category_view' && selectedCategoryNav) {
        categoryToFetch = selectedCategoryNav;
      } else if (currentView === 'products' && selectedSupplierId) {
        supplierToFetch = selectedSupplierId;
      }
      // Se añade 'await' para esperar a que fetchProducts termine de actualizar el estado 'products'
      await fetchProducts(searchTerm, categoryToFetch, supplierToFetch);

      setEditingCell(null); // Ahora se resetea el estado después de que los productos se han actualizado
      setMessage('¡Producto actualizado exitosamente!');

    } catch (err) {
      console.error("Error al actualizar el producto en línea:", err.response ? err.response.data : err.message);
      setError('Error al guardar el cambio. Verifica que el valor sea válido y el backend esté funcionando.');
      // En caso de error, también es bueno resetear el modo de edición y refrescar para mostrar el valor original.
      let categoryToFetch = null;
      let supplierToFetch = null;
      if (currentView === 'category_view' && selectedCategoryNav) {
        categoryToFetch = selectedCategoryNav;
      } else if (currentView === 'products' && selectedSupplierId) {
        supplierToFetch = selectedSupplierId;
      }
      await fetchProducts(searchTerm, categoryToFetch, supplierToFetch); // Refrescar para mostrar el valor original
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
      // Restaurar el valor original si se presiona Escape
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
  const filteredProducts = products.filter(product => {
    const matchesSearch = searchTerm === '' ||
      product.referencia_articulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.descripcion.toLowerCase().includes(searchTerm.toLowerCase());

    let matchesCategory = true;
    // Si estamos en la vista de categoría Y la categoría 'Bar' está seleccionada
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
  });

  const selectedSupplierName = selectedSupplierId
    ? suppliersForNav.find(s => s.id === selectedSupplierId)?.name || 'Desconocido'
    : 'Todos los Productos';

  const selectedCategoryName = selectedCategoryNav || 'Todos';

  // Filtra los productos que necesitan ser ordenados (cantidad_solicitada > 0)
  const productsToOrder = products.filter(product => product.cantidad_solicitada > 0);

  // Lógica: Productos pendientes de compra para la categoría "Bar"
  const productsToOrderByCategory = productsToOrder.filter(product =>
    product.category === 'Bar' // Siempre filtrar por 'Bar'
  );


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

        {/* Único botón de Categoría "Bar" */}
        {/* MODIFICADO: Añadir un contenedor para agrupar los botones de Bar */}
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
          {/* Nuevo botón para "Pendientes de Compra" dentro de la categoría "Bar" */}
          {/* Este botón solo aparecerá si ya estamos en la vista de categoría 'Bar' (se puede simplificar) */}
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
        {/* FIN MODIFICADO */}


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

        {/* MODIFICADO: Nuevo botón para la "Sección del Bar" que usa el nuevo componente */}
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
        {/* FIN MODIFICADO */}

        {/* Botones de Proveedor (Filtrados dinámicamente) */}
        {suppliersNavLoading ? (
          <span className="nav-loading">Cargando proveedores...</span>
        ) : suppliersNavError ? (
          <span className="nav-error">Error al cargar proveedores.</span>
        ) : (
          suppliersForNav
            .filter(supplier =>
              // ÚLTIMA MODIFICACIÓN: Lógica de filtrado de proveedores para la barra de navegación
              // Si estoy en la Sección del Bar, MUESTRA SOLO los proveedores del bar
              (currentView === 'bar_section' && supplier.isBarSupplier) ||
              // Si NO estoy en la Sección del Bar, MUESTRA SOLO los proveedores que NO son del bar
              (currentView !== 'bar_section' && !supplier.isBarSupplier)
            )
            .map(supplier => (
              <button
                key={supplier.id}
                // ÚLTIMA MODIFICACIÓN: El botón de proveedor se activa si la vista es 'products' O 'bar_section' y el proveedor está seleccionado
                className={((currentView === 'products' || currentView === 'bar_section') && selectedSupplierId === supplier.id) ? 'nav-button active' : 'nav-button'}
                onClick={() => {
                  // ÚLTIMA MODIFICACIÓN: Mantener la vista actual si es 'bar_section', de lo contrario ir a 'products'
                  setCurrentView(currentView === 'bar_section' ? 'bar_section' : 'products');
                  setShowProductForm(false);
                  setProductToEdit(null);
                  setSelectedSupplierId(supplier.id); // Establecer el proveedor seleccionado
                  setSelectedCategoryNav(null); // Deseleccionar cualquier categoría
                  setSearchTerm('');
                  setShowCategoryOrders(false);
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
            setSearchTerm('');
            setSelectedSupplierId(null);
            setSelectedCategoryNav(null);
            setShowCategoryOrders(false);
          }}
        >
          Gestión de Proveedores
        </button>
      </nav>

      <main>
        {/* Renderizado condicional para la vista de Productos General / Por Proveedor / Por Categoría */}
        {/* SIMPLIFICADO: Un solo Fragment que maneja la lógica de ProductForm vs Tabla */}
        {(currentView === 'products' || currentView === 'category_view') && (
          <> {/* Fragmento que envuelve toda la sección de productos */}
            {showProductForm ? (
              <ProductForm
                onProductAdded={handleProductAdded}
                productToEdit={productToEdit}
                onProductUpdated={handleProductUpdated}
                onCancelEdit={handleCancelProductEdit}
                suppliers={suppliersForNav} // Pasa todos los proveedores
                categories={categories} // Pasamos la lista de categorías simplificada
                API_BASE_URL={API_BASE_URL}
                // Preseleccionar categoría si estamos en la vista 'Bar'
                defaultCategory={currentView === 'category_view' && selectedCategoryNav === 'Bar' ? 'Bar' : null}
              />
            ) : (
              <> {/* Fragmento para la tabla de productos y el botón de añadir */}
                {!showCategoryOrders && ( // El botón de añadir solo si no estamos en la vista de pendientes
                  <button className="add-product-button" onClick={() => setShowProductForm(true)}>
                    Añadir Nuevo Producto
                  </button>
                )}
                <h2>
                  Lista de Productos
                  {currentView === 'products' && selectedSupplierId ? `- ${selectedSupplierName}` : ''}
                  {currentView === 'category_view' && selectedCategoryNav && !showCategoryOrders ? `- ${selectedCategoryNav}` : ''}
                  {currentView === 'products' && !selectedSupplierId && !selectedCategoryNav ? '- Todos' : ''}
                  {showCategoryOrders && selectedCategoryNav ? `- Pendientes de Compra: ${selectedCategoryNav}` : ''}
                </h2>

                {/* Barra de búsqueda */}
                <div className="search-bar-container">
                  <input
                    type="text"
                    placeholder="Buscar por referencia o descripción..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="search-input"
                  />
                </div>

                {/* Mensajes de carga, error o no productos encontrados */}
                {loading && !message && !error ? (
                  <p>Cargando productos...</p>
                ) : error ? (
                  <p style={{ color: 'red' }}>{error}</p>
                ) : (showCategoryOrders ? productsToOrderByCategory : filteredProducts).length === 0 ? (
                  <p>No se encontraron productos {searchTerm ? `con el término "${searchTerm}"` : ''}
                    {currentView === 'products' && selectedSupplierId ? ` para ${selectedSupplierName}` : ''}
                    {currentView === 'category_view' && selectedCategoryNav && !showCategoryOrders ? ` en la categoría "${selectedCategoryNav}"` : ''}
                    {showCategoryOrders && selectedCategoryNav ? ` pendientes de compra en la categoría "${selectedCategoryNav}"` : ''}
                    . ¡Añade algunos!</p>
                ) : (
                  // Tabla de productos
                  <table className="inventory-table">
                    <thead>
                      <tr>
                        <th>Ref. Artículo</th>
                        <th>Descripción</th>
                        <th>Unidad</th>
                        <th>Presentación</th>
                        <th>Categoría</th> {/* Nueva columna para categoría */}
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
                      {(showCategoryOrders && selectedCategoryNav === 'Bar' ? productsToOrderByCategory : filteredProducts).map((product) => (
                        <tr key={product.id} className={product.inventario_actual <= product.stock_minimo ? 'low-stock' : ''}>
                          <td>{product.referencia_articulo}</td>
                          <td>{product.descripcion}</td>
                          <td>{product.unidad}</td>
                          <td>{product.presentacion}</td>
                          <td>{product.category}</td> {/* Mostrar la categoría */}
                          <td>{product.stock_minimo_base}</td>
                          <td
                            onDoubleClick={() => handleDoubleClick(product.id, 'stock_minimo', product.stock_minimo)}
                            className="editable-cell"
                          >
                            {editingCell && editingCell.productId === product.id && editingCell.fieldName === 'stock_minimo' ? (
                              <input
                                type="number"
                                value={tempCellValue}
                                onChange={handleChange} // Usa la función handleChange definida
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
                                onChange={handleChange} // Usa la función handleChange definida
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
          </>
        )}

        {/* Renderizado condicional para la vista de "Productos Pendientes de Compra" (Todos) */}
        {currentView === 'products_to_order' && (
          <div className="products-to-order-section">
            <h2>Productos Pendientes de Compra ({productsToOrder.length})</h2>
            {loading && <p>Cargando productos...</p>}
            {error && <p style={{ color: 'red' }}>{error}</p>}
            {!loading && !error && productsToOrder.length === 0 ? (
              <p>¡No hay productos pendientes de compra en este momento!</p>
            ) : (
              <p>Estos son los productos que necesitan ser solicitados a sus proveedores:</p>
            )}
            {!loading && !error && productsToOrder.length > 0 && (
              <table className="inventory-table order-table">
                <thead>
                  <tr>
                    <th>Ref. Artículo</th>
                    <th>Descripción</th>
                    <th>Cantidad a Solicitar</th>
                    <th>Unidad</th>
                    <th>Presentación</th>
                    <th>Categoría</th>
                    <th>Proveedor</th>
                  </tr>
                </thead>
                <tbody>
                  {productsToOrder.map(product => (
                    <tr key={product.id}>
                      <td>{product.referencia_articulo}</td>
                      <td>{product.descripcion}</td>
                      <td>{product.cantidad_solicitada}</td>
                      <td>{product.unidad}</td>
                      <td>{product.presentacion}</td>
                      <td>{product.category}</td>
                      <td>{product.Supplier ? product.Supplier.name : 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Renderizado condicional para la vista de "Gestión de Proveedores" */}
        {currentView === 'suppliers' && (
          <SupplierList onSupplierChange={fetchSuppliersForNav} API_BASE_URL={API_BASE_URL} />
        )}

        {/* Renderizado condicional para la vista de "Historial de Movimientos" */}
        {currentView === 'history' && (
          <InventoryHistory API_BASE_URL={API_BASE_URL} />
        )}

        {/* NUEVO: Renderizado condicional para la sección del Bar (el nuevo componente) */}
        {currentView === 'bar_section' && (
          <BarSection API_BASE_URL={API_BASE_URL} />
        )}
        {/* FIN NUEVO */}
      </main>

      {/* MODAL PARA DAR DE BAJA */}
      {showBajaModal && selectedProductForAction && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Dar de Baja: {selectedProductForAction.descripcion}</h3>
            <p>Inventario Actual: {selectedProductForAction.inventario_actual}</p>
            <label>
              Cantidad a dar de baja:
              <input
                type="number"
                value={actionQuantity}
                onChange={(e) => setActionQuantity(e.target.value)}
                min="1"
                max={selectedProductForAction.inventario_actual}
                className="modal-input"
              />
            </label>
            <label>
              Motivo (opcional):
              <textarea
                value={actionDescription}
                onChange={(e) => setActionDescription(e.target.value)}
                rows="3"
                className="modal-textarea"
              ></textarea>
            </label>
            <div className="modal-actions">
              <button onClick={closeBajaModal} className="button-cancel">Cancelar</button>
              <button onClick={submitBaja} className="button-confirm">Confirmar Baja</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PARA PRODUCTO DAÑADO */}
      {showDanadoModal && selectedProductForAction && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Marcar como Dañado: {selectedProductForAction.descripcion}</h3>
            <p>Inventario Actual: {selectedProductForAction.inventario_actual}</p>
            <label>
              Cantidad de unidades dañadas:
              <input
                type="number"
                value={actionQuantity}
                onChange={(e) => setActionQuantity(e.target.value)}
                min="1"
                max={selectedProductForAction.inventario_actual}
                className="modal-input"
              />
            </label>
            <label>
              Descripción del daño (opcional):
              <textarea
                value={actionDescription}
                onChange={(e) => setActionDescription(e.target.value)}
                rows="3"
                className="modal-textarea"
              ></textarea>
            </label>
            <div className="modal-actions">
              <button onClick={closeDanadoModal} className="button-cancel">Cancelar</button>
              <button onClick={submitDanado} className="button-confirm">Confirmar Daño</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;