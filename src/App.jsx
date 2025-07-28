import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import ProductForm from './ProductForm';
import SupplierList from './SupplierList';
import InventoryHistory from './InventoryHistory';
import './App.css'; // Asegúrate de que este archivo CSS existe y lo tienes para los estilos generales

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function App() {
  // --- Estados de la aplicación ---
  const [products, setProducts] = useState([]); // Almacena la lista de productos
  const [loading, setLoading] = useState(true); // Indica si los datos están cargando
  const [error, setError] = useState(null); // Almacena mensajes de error
  const [showProductForm, setShowProductForm] = useState(false); // Controla la visibilidad del formulario de producto
  const [productToEdit, setProductToEdit] = useState(null); // Almacena el producto a editar
  const [currentView, setCurrentView] = useState('products'); // Controla la vista actual: 'products', 'bar_products', 'products_to_order', 'history', 'suppliers'
  const [editingCell, setEditingCell] = useState(null); // Estado para la edición de celdas en línea (productoId, fieldName)
  const [tempCellValue, setTempCellValue] = useState(''); // Valor temporal para la celda en edición

  const [searchTerm, setSearchTerm] = useState(''); // Término de búsqueda para filtrar productos

  const [suppliersForNav, setSuppliersForNav] = useState([]); // Lista de proveedores para la navegación
  const [suppliersNavLoading, setSuppliersNavLoading] = useState(true); // Indica si los proveedores están cargando
  const [suppliersNavError, setSuppliersNavError] = useState(null); // Errores al cargar proveedores
  const [selectedSupplierId, setSelectedSupplierId] = useState(null); // ID del proveedor seleccionado para filtrar (solo para la vista 'products' general)
  const [message, setMessage] = useState(''); // Mensajes de éxito para el usuario

  // ESTADOS PARA LOS NUEVOS MODALES
  const [showBajaModal, setShowBajaModal] = useState(false);
  const [showDanadoModal, setShowDanadoModal] = useState(false);
  const [selectedProductForAction, setSelectedProductForAction] = useState(null); // Producto para dar de baja/dañado
  const [actionQuantity, setActionQuantity] = useState(''); // Cantidad para baja o dañado
  const [actionDescription, setActionDescription] = useState(''); // Descripción para baja o dañado

  // Definición de categorías disponibles (se usará en ProductForm)
  const categories = [
    { name: 'Bar', value: 'Bar' },
    { name: 'Cocina', value: 'Cocina' },
    { name: 'Almacén', value: 'Almacén' },
    { name: 'Despensa', value: 'Despensa' },
    { name: 'Limpieza', value: 'Limpieza' },
    { name: 'Oficina', value: 'Oficina' },
  ];

  // --- Funciones de Fetch de Datos ---

  /**
   * `fetchProducts`
   * Obtiene la lista de productos desde la API, aplicando filtros de búsqueda, categoría y proveedor.
   * La lógica de filtro de categoría se aplica aquí si `categoryFilter` se proporciona.
   */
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
      setError(null);
    } catch (err) {
      console.error("Error al obtener los productos:", err);
      setError("No se pudieron cargar los productos. Asegúrate de que el backend esté corriendo.");
    } finally {
      setLoading(false);
    }
  }, []); // Dependencias vacías, ya que los parámetros se pasan directamente

  /**
   * `fetchSuppliersForNav`
   * Obtiene la lista de proveedores para ser utilizada en la navegación/filtros y en el formulario de producto.
   */
  const fetchSuppliersForNav = useCallback(async () => {
    try {
      setSuppliersNavLoading(true);
      const response = await axios.get(`${API_BASE_URL}/api/suppliers`);
      setSuppliersForNav(response.data);
      setSuppliersNavError(null);
    } catch (err) {
      console.error("Error al obtener proveedores para la navegación:", err);
      setSuppliersNavError("No se pudieron cargar los proveedores para la navegación.");
    } finally {
      setSuppliersNavLoading(false);
    }
  }, []);

  // --- Efectos (useEffect) ---

  // Efecto para cargar los proveedores al inicio de la aplicación
  useEffect(() => {
    fetchSuppliersForNav();
  }, [fetchSuppliersForNav]);

  // Efecto principal para cargar productos cuando cambian la vista, filtros o término de búsqueda
  useEffect(() => {
    let categoryToFetch = null;
    let supplierToFetch = null;

    if (currentView === 'products') {
      supplierToFetch = selectedSupplierId; // La vista 'products' usa el filtro de proveedor seleccionado
      categoryToFetch = null; // En la vista 'products', no se filtra por categoría (se usan los proveedores o todos)
    } else if (currentView === 'bar_products') {
      categoryToFetch = 'Bar'; // La vista 'bar_products' siempre filtra por categoría 'Bar'
      supplierToFetch = null; // Reiniciar filtro de proveedor para la vista 'Bar'
    } else if (currentView === 'products_to_order') {
      // La vista 'products_to_order' se encarga de su propio filtrado en el frontend
      // y no necesita categoría ni proveedor desde aquí para la llamada inicial.
      categoryToFetch = null;
      supplierToFetch = null;
    } else {
      // Para otras vistas como 'history' o 'suppliers', no se cargan productos, así que se sale.
      return;
    }

    fetchProducts(searchTerm, categoryToFetch, supplierToFetch);

  }, [currentView, selectedSupplierId, searchTerm, fetchProducts]); // Añadimos selectedSupplierId como dependencia

  // --- Manejadores de Eventos y Lógica de Negocio ---

  /**
   * `handleProductAdded`
   * Se ejecuta cuando se añade un nuevo producto. Refresca la lista de productos según la vista actual.
   */
  const handleProductAdded = () => {
    // Determinar los filtros a usar para refrescar según la vista actual
    let categoryToFetch = null;
    let supplierToFetch = null;
    if (currentView === 'bar_products') {
      categoryToFetch = 'Bar';
    } else if (currentView === 'products') {
      supplierToFetch = selectedSupplierId;
    }
    fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
    setShowProductForm(false);
    setProductToEdit(null);
  };

  /**
   * `handleProductUpdated`
   * Se ejecuta cuando se actualiza un producto. Refresca la lista de productos según la vista actual.
   */
  const handleProductUpdated = () => {
    // Determinar los filtros a usar para refrescar según la vista actual
    let categoryToFetch = null;
    let supplierToFetch = null;
    if (currentView === 'bar_products') {
      categoryToFetch = 'Bar';
    } else if (currentView === 'products') {
      supplierToFetch = selectedSupplierId;
    }
    fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
    setShowProductForm(false);
    setProductToEdit(null);
  };

  /**
   * `handleDeleteProduct`
   * Maneja la eliminación de un producto. Pide confirmación y luego llama a la API.
   */
  const handleDeleteProduct = async (productId) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este producto?')) {
      try {
        await axios.delete(`${API_BASE_URL}/api/products/${productId}`);
        // Refrescar la vista activa después de eliminar
        let categoryToFetch = null;
        let supplierToFetch = null;
        if (currentView === 'bar_products') {
          categoryToFetch = 'Bar';
        } else if (currentView === 'products') {
          supplierToFetch = selectedSupplierId;
        }
        fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
        setMessage(`Producto con ID ${productId} eliminado.`);
      } catch (err) {
        console.error("Error al eliminar el producto:", err.response ? err.response.data : err.message);
        setError('Error al eliminar el producto.');
      } finally {
        setTimeout(() => { setMessage(''); setError(''); }, 5000); // Limpia mensajes después de 5 segundos
      }
    }
  };

  /**
   * `handleEditProduct`
   * Prepara el formulario para editar un producto existente.
   */
  const handleEditProduct = (product) => {
    setProductToEdit(product);
    setShowProductForm(true);
    setEditingCell(null); // Asegura que no haya celdas en edición cuando se abre el formulario
  };

  /**
   * `handleCancelProductEdit`
   * Cancela la edición de un producto y cierra el formulario.
   */
  const handleCancelProductEdit = () => {
    setProductToEdit(null);
    setShowProductForm(false);
  };

  // Campos que pueden ser editados directamente en la tabla
  const editableFields = ['stock_minimo', 'inventario_actual'];

  /**
   * `handleDoubleClick`
   * Activa la edición en línea de una celda al hacer doble clic.
   */
  const handleDoubleClick = (productId, fieldName, currentValue) => {
    if (editableFields.includes(fieldName)) {
      setEditingCell({ productId, fieldName });
      setTempCellValue(currentValue);
    }
  };

  /**
   * `handleChange`
   * Actualiza el valor temporal de la celda mientras se edita.
   */
  const handleChange = (e) => {
    setTempCellValue(e.target.value);
  };

  /**
   * `handleSaveInlineEdit`
   * Guarda los cambios de una edición en línea en la base de datos.
   * Calcula `stock_maximo` y `cantidad_solicitada` automáticamente.
   */
  const handleSaveInlineEdit = async (productId, fieldName, newValue) => {
    try {
      const parsedValue = parseInt(newValue);
      if (isNaN(parsedValue)) {
        alert('Por favor, ingresa un número válido.');
        setEditingCell(null);
        // Refrescar la vista activa en caso de error o valor no válido
        let categoryToFetch = null;
        let supplierToFetch = null;
        if (currentView === 'bar_products') {
          categoryToFetch = 'Bar';
        } else if (currentView === 'products') {
          supplierToFetch = selectedSupplierId;
        }
        fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
        return;
      }

      const productToUpdate = products.find(p => p.id === productId);
      if (!productToUpdate) {
        throw new Error('Producto no encontrado para actualización en línea.');
      }

      let updateData = { ...productToUpdate, [fieldName]: parsedValue };
      if (fieldName === 'stock_minimo') {
        updateData.stock_maximo = Math.ceil(parsedValue * 1.30); // Calcula stock_maximo basado en stock_minimo
        updateData.cantidad_solicitada = Math.max(0, updateData.stock_maximo - updateData.inventario_actual);
      } else if (fieldName === 'inventario_actual') {
        updateData.cantidad_solicitada = Math.max(0, updateData.stock_maximo - parsedValue); // Recalcula cantidad_solicitada
      }
      delete updateData.Supplier; // Elimina el objeto Supplier para evitar problemas en el PUT

      await axios.put(`${API_BASE_URL}/api/products/${productId}`, updateData);

      // Refrescar la vista activa después de la actualización en línea
      let categoryToFetch = null;
      let supplierToFetch = null;
      if (currentView === 'bar_products') {
        categoryToFetch = 'Bar';
      } else if (currentView === 'products') {
        supplierToFetch = selectedSupplierId;
      }
      fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
      setEditingCell(null);
      setMessage('¡Producto actualizado exitosamente!');
    } catch (err) {
      console.error("Error al actualizar el producto en línea:", err.response ? err.response.data : err.message);
      setError('Error al guardar el cambio. Verifica que el valor sea válido y el backend esté funcionando.');
      // Refrescar la vista activa
      let categoryToFetch = null;
      let supplierToFetch = null;
      if (currentView === 'bar_products') {
        categoryToFetch = 'Bar';
      } else if (currentView === 'products') {
        supplierToFetch = selectedSupplierId;
      }
      fetchProducts(searchTerm, categoryToFetch, supplierToFetch);
      setEditingCell(null);
    } finally {
      setTimeout(() => {
        setMessage('');
        setError('');
      }, 5000);
    }
  };

  /**
   * `handleBlur`
   * Se activa cuando la celda editable pierde el foco. Guarda el cambio.
   */
  const handleBlur = (productId, fieldName) => {
    handleSaveInlineEdit(productId, fieldName, tempCellValue);
  };

  /**
   * `handleKeyDown`
   * Maneja las pulsaciones de teclado en la celda editable.
   * Enter guarda, Escape cancela la edición.
   */
  const handleKeyDown = (e, productId, fieldName) => {
    if (e.key === 'Enter') {
      e.target.blur(); // Simula un blur para activar handleBlur y guardar
    } else if (e.key === 'Escape') {
      setEditingCell(null); // Cancela la edición
      setTempCellValue(products.find(p => p.id === productId)?.[fieldName] || ''); // Restaura el valor original
    }
  };

  /**
   * `handleActivateHighSeason`
   * Activa la temporada alta, aumentando el stock mínimo de todos los productos en un 30%.
   */
  const handleActivateHighSeason = async () => {
    if (window.confirm('¿Estás seguro de que quieres activar la temporada alta (aumentar Stock Mínimo en 30% para todos los productos)? Esto también ajustará el Stock Máximo y la Cantidad Solicitada.')) {
      try {
        setLoading(true);
        await axios.post(`${API_BASE_URL}/api/products/activate-high-season`);
        setMessage('¡Temporada alta activada y productos ajustados!');
        // Refrescar la vista activa después de la acción de temporada
        let categoryToFetch = null;
        let supplierToFetch = null;
        if (currentView === 'bar_products') {
          categoryToFetch = 'Bar';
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

  /**
   * `handleDeactivateHighSeason`
   * Desactiva la temporada alta, restaurando el stock mínimo a sus valores base.
   */
  const handleDeactivateHighSeason = async () => {
    if (window.confirm('¿Estás seguro de que quieres desactivar la temporada alta (restaurar Stock Mínimo a valores base para todos los productos)? Esto también ajustará el Stock Máximo y la Cantidad Solicitada.')) {
      try {
        setLoading(true);
        await axios.post(`${API_BASE_URL}/api/products/deactivate-high-season`);
        setMessage('¡Temporada alta desactivada y productos restaurados!');
        // Refrescar la vista activa
        let categoryToFetch = null;
        let supplierToFetch = null;
        if (currentView === 'bar_products') {
          categoryToFetch = 'Bar';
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

  /**
   * `handlePrint`
   * Llama a la función de impresión del navegador.
   */
  const handlePrint = () => {
    window.print();
  };

  /**
   * `openBajaModal`
   * Abre el modal para dar de baja un producto.
   */
  const openBajaModal = (product) => {
    setSelectedProductForAction(product);
    setActionQuantity('');
    setActionDescription('');
    setShowBajaModal(true);
  };

  /**
   * `closeBajaModal`
   * Cierra el modal "Dar de Baja".
   */
  const closeBajaModal = () => {
    setShowBajaModal(false);
    setSelectedProductForAction(null);
  };

  /**
   * `submitBaja`
   * Envía la solicitud para dar de baja un producto a la API.
   * Realiza validaciones de cantidad.
   */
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
      // Refrescar la vista activa
      let categoryToFetch = null;
      let supplierToFetch = null;
      if (currentView === 'bar_products') {
        categoryToFetch = 'Bar';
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

  /**
   * `openDanadoModal`
   * Abre el modal para marcar un producto como dañado.
   */
  const openDanadoModal = (product) => {
    setSelectedProductForAction(product);
    setActionQuantity('');
    setActionDescription('');
    setShowDanadoModal(true);
  };

  /**
   * `closeDanadoModal`
   * Cierra el modal "Dañado".
   */
  const closeDanadoModal = () => {
    setShowDanadoModal(false);
    setSelectedProductForAction(null);
  };

  /**
   * `submitDanado`
   * Envía la solicitud para marcar un producto como dañado a la API.
   * Realiza validaciones de cantidad.
   */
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
      // Refrescar la vista activa
      let categoryToFetch = null;
      let supplierToFetch = null;
      if (currentView === 'bar_products') {
        categoryToFetch = 'Bar';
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

  // --- Lógica de filtrado de productos para mostrar en la tabla principal ---
  const filteredProducts = products.filter(product => {
    const matchesSearch = searchTerm === '' ||
      product.referencia_articulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.descripcion.toLowerCase().includes(searchTerm.toLowerCase());

    let matchesCategory = true;
    if (currentView === 'bar_products') {
      matchesCategory = product.category === 'Bar'; // En la vista 'Bar', solo se muestran productos de categoría 'Bar'
    } else if (currentView === 'products' && selectedSupplierId) {
      // En la vista 'products' (Todos los Productos), si hay un proveedor seleccionado, se filtra por él
      return matchesSearch && product.supplierId === selectedSupplierId;
    }

    // Para la vista 'products' (sin proveedor seleccionado) o 'bar_products' (ya filtrado por categoría)
    return matchesSearch && matchesCategory;
  });

  // Obtiene el nombre del proveedor seleccionado para mostrar en el título
  const selectedSupplierName = selectedSupplierId
    ? suppliersForNav.find(s => s.id === selectedSupplierId)?.name || 'Desconocido'
    : 'Todos los Productos'; // Se muestra solo en la vista 'products'

  // Filtra los productos que necesitan ser ordenados (cantidad_solicitada > 0)
  const productsToOrder = products.filter(product => product.cantidad_solicitada > 0);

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
          disabled={loading} // Deshabilita el botón mientras se carga
        >
          Activar Temporada Alta (+30% Stock Mínimo)
        </button>
        <button
          onClick={handleDeactivateHighSeason}
          className="seasonal-button low-season-button"
          disabled={loading} // Deshabilita el botón mientras se carga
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
          className={currentView === 'products' && !selectedSupplierId ? 'nav-button active' : 'nav-button'}
          onClick={() => {
            setCurrentView('products');
            setShowProductForm(false);
            setProductToEdit(null);
            setSelectedSupplierId(null); // Deseleccionar cualquier proveedor al ir a "Todos los Productos"
            setSearchTerm('');
          }}
        >
          Todos los Productos
        </button>

        {/* NUEVO BOTÓN PARA LA SECCIÓN DE BAR */}
        <button
          className={currentView === 'bar_products' ? 'nav-button active' : 'nav-button'}
          onClick={() => {
            setCurrentView('bar_products');
            setShowProductForm(false);
            setProductToEdit(null);
            setSelectedSupplierId(null); // Resetear proveedor para la vista de Bar
            setSearchTerm('');
          }}
        >
          Bar
        </button>

        {/* Botón "Productos Pendientes de Compra" */}
        <button
          className={currentView === 'products_to_order' ? 'nav-button active' : 'nav-button'}
          onClick={() => {
            setCurrentView('products_to_order');
            setShowProductForm(false);
            setProductToEdit(null);
            setSelectedSupplierId(null);
            setSearchTerm('');
          }}
        >
          Productos Pendientes de Compra
        </button>

        {/* Botón "Historial de Movimientos" */}
        <button
          className={currentView === 'history' ? 'nav-button active' : 'nav-button'}
          onClick={() => {
            setCurrentView('history');
            setShowProductForm(false);
            setProductToEdit(null);
            setSelectedSupplierId(null);
            setSearchTerm('');
          }}
        >
          Historial de Movimientos
        </button>

        {/* Botones de Proveedor (solo visibles en la vista de 'products' general) */}
        {suppliersNavLoading ? (
          <span className="nav-loading">Cargando proveedores...</span>
        ) : suppliersNavError ? (
          <span className="nav-error">Error al cargar proveedores.</span>
        ) : (
          // Los botones de proveedor solo se muestran y funcionan en la vista "Todos los Productos"
          currentView === 'products' && suppliersForNav.map(supplier => (
            <button
              key={supplier.id}
              className={selectedSupplierId === supplier.id ? 'nav-button active' : 'nav-button'}
              onClick={() => {
                setCurrentView('products'); // Asegurar que estamos en la vista de productos
                setShowProductForm(false);
                setProductToEdit(null);
                setSelectedSupplierId(supplier.id);
                setSearchTerm('');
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
            setSelectedSupplierId(null); // Resetear proveedor
          }}
        >
          Gestión de Proveedores
        </button>
      </nav>

      <main>
        {/* Renderizado condicional para la vista de Productos General */}
        {currentView === 'products' && (
          <>
            {/* Botón para añadir nuevo producto (oculto si el formulario está abierto) */}
            {!showProductForm && (
              <button className="add-product-button" onClick={() => setShowProductForm(true)}>
                Añadir Nuevo Producto
              </button>
            )}

            {/* Formulario de Producto (visible para añadir/editar) */}
            {showProductForm && (
              <ProductForm
                onProductAdded={handleProductAdded}
                productToEdit={productToEdit}
                onProductUpdated={handleProductUpdated}
                onCancelEdit={handleCancelProductEdit}
                suppliers={suppliersForNav}
                categories={categories} // Pasa todas las categorías disponibles
                API_BASE_URL={API_BASE_URL}
                defaultCategory={null} // En la vista general, no hay categoría predeterminada
              />
            )}

            {/* Tabla de Productos (visible solo si el formulario no está abierto) */}
            {!showProductForm && (
              <>
                <h2>Lista de Productos {selectedSupplierId ? `- ${selectedSupplierName}` : ''}</h2>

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
                ) : filteredProducts.length === 0 ? (
                  <p>No se encontraron productos {searchTerm ? `con el término "${searchTerm}"` : ''}
                    {selectedSupplierId ? ` para ${selectedSupplierName}` : ''}. ¡Añade algunos!</p>
                ) : (
                  // Tabla de productos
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
                        <tr key={product.id}>
                          <td>{product.referencia_articulo}</td>
                          <td>{product.descripcion}</td>
                          <td>{product.unidad}</td>
                          <td>{product.presentacion}</td>
                          <td>{product.category}</td>
                          <td>{product.stock_minimo_base}</td>
                          {/* Celda editable para Stock Mínimo */}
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
                          {/* Celda editable para Inventario Actual */}
                          <td
                            onDoubleClick={() => handleDoubleClick(product.id, 'inventario_actual', product.inventario_actual)}
                            className="editable-cell"
                          >
                            {editingCell && editingCell.productId === product.id && editingCell.fieldName === 'inventario_actual' ? (
                              <input
                                type="number"
                                value={tempCellValue}
                                onChange={e => setTempCellValue(e.target.value)}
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
                          <td>
                            {/* Botones de acción para cada producto */}
                            <button
                              className="action-button edit-button"
                              onClick={() => handleEditProduct(product)}
                            >
                              Editar
                            </button>
                            <button
                              className="action-button delete-button"
                              onClick={() => handleDeleteProduct(product.id)}
                            >
                              Eliminar
                            </button>
                            <button
                              className="action-button baja-button"
                              onClick={() => openBajaModal(product)}
                            >
                              Dar de Baja
                            </button>
                            <button
                              className="action-button danado-button"
                              onClick={() => openDanadoModal(product)}
                            >
                              Dañado
                            </button>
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

        {/* Renderizado condicional para la vista de Productos de BAR */}
        {currentView === 'bar_products' && (
          <>
            {!showProductForm && (
              <button className="add-product-button" onClick={() => setShowProductForm(true)}>
                Añadir Nuevo Producto de Bar
              </button>
            )}

            {showProductForm && (
              <ProductForm
                onProductAdded={handleProductAdded}
                productToEdit={productToEdit}
                onProductUpdated={handleProductUpdated}
                onCancelEdit={handleCancelProductEdit}
                suppliers={suppliersForNav}
                categories={categories} // Pasa todas las categorías
                API_BASE_URL={API_BASE_URL}
                defaultCategory="Bar" // AQUÍ se preselecciona la categoría "Bar"
              />
            )}

            {!showProductForm && (
              <>
                <h2>Lista de Productos - Bar</h2>

                {/* Barra de búsqueda para la vista de Bar */}
                <div className="search-bar-container">
                  <input
                    type="text"
                    placeholder="Buscar por referencia o descripción en Bar..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="search-input"
                  />
                </div>

                {loading && !message && !error ? (
                  <p>Cargando productos de Bar...</p>
                ) : error ? (
                  <p style={{ color: 'red' }}>{error}</p>
                ) : filteredProducts.length === 0 ? (
                  <p>No se encontraron productos de Bar {searchTerm ? `con el término "${searchTerm}"` : ''}. ¡Añade algunos!</p>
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
                        <tr key={product.id}>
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
                                onChange={e => setTempCellValue(e.target.value)}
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
                          <td>
                            <button
                              className="action-button edit-button"
                              onClick={() => handleEditProduct(product)}
                            >
                              Editar
                            </button>
                            <button
                              className="action-button delete-button"
                              onClick={() => handleDeleteProduct(product.id)}
                            >
                              Eliminar
                            </button>
                            <button
                              className="action-button baja-button"
                              onClick={() => openBajaModal(product)}
                            >
                              Dar de Baja
                            </button>
                            <button
                              className="action-button danado-button"
                              onClick={() => openDanadoModal(product)}
                            >
                              Dañado
                            </button>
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


        {/* Renderizado condicional para la vista de "Productos Pendientes de Compra" */}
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
                    <th>Categoría</th> {/* Añadida columna de Categoría */}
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
                      <td>{product.category}</td> {/* Mostrar Categoría */}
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
      </main>

      {/* MODAL PARA DAR DE BAJA */}
      {showBajaModal && selectedProductForAction && (
        <div className="modal-overlay" style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex',
          justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <div className="modal-content" style={{
            backgroundColor: 'white', padding: '30px', borderRadius: '8px',
            maxWidth: '500px', width: '90%', boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
            display: 'flex', flexDirection: 'column', gap: '15px'
          }}>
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
                style={{ width: '100%', padding: '8px', margin: '5px 0' }}
              />
            </label>
            <label>
              Motivo (opcional):
              <textarea
                value={actionDescription}
                onChange={(e) => setActionDescription(e.target.value)}
                rows="3"
                className="modal-textarea"
                style={{ width: '100%', padding: '8px', margin: '5px 0' }}
              ></textarea>
            </label>
            <div className="modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button onClick={closeBajaModal} className="button-cancel">Cancelar</button>
              <button onClick={submitBaja} className="button-confirm">Confirmar Baja</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PARA PRODUCTO DAÑADO */}
      {showDanadoModal && selectedProductForAction && (
        <div className="modal-overlay" style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex',
          justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <div className="modal-content" style={{
            backgroundColor: 'white', padding: '30px', borderRadius: '8px',
            maxWidth: '500px', width: '90%', boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
            display: 'flex', flexDirection: 'column', gap: '15px'
          }}>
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
                style={{ width: '100%', padding: '8px', margin: '5px 0' }}
              />
            </label>
            <label>
              Descripción del daño (opcional):
              <textarea
                value={actionDescription}
                onChange={(e) => setActionDescription(e.target.value)}
                rows="3"
                className="modal-textarea"
                style={{ width: '100%', padding: '8px', margin: '5px 0' }}
              ></textarea>
            </label>
            <div className="modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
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