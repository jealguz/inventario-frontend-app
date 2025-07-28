import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import ProductForm from './ProductForm';
import SupplierList from './SupplierList';
import InventoryHistory from './InventoryHistory';
import './App.css'; // Asegúrate de que este archivo CSS existe y lo tienes para los estilos generales

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [productToEdit, setProductToEdit] = useState(null);
  const [currentView, setCurrentView] = useState('products'); // 'products', 'bar_products', 'products_to_order', 'history', 'suppliers'
  const [editingCell, setEditingCell] = useState(null);
  const [tempCellValue, setTempCellValue] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null); 

  const [suppliersForNav, setSuppliersForNav] = useState([]);
  const [suppliersNavLoading, setSuppliersNavLoading] = useState(true);
  const [suppliersNavError, setSuppliersNavError] = useState(null);
  const [selectedSupplierId, setSelectedSupplierId] = useState(null);
  const [message, setMessage] = useState('');

  const [showBajaModal, setShowBajaModal] = useState(false);
  const [showDanadoModal, setShowDanadoModal] = useState(false);
  const [selectedProductForAction, setSelectedProductForAction] = useState(null);
  const [actionQuantity, setActionQuantity] = useState('');
  const [actionDescription, setActionDescription] = useState('');

  const categories = [
    { name: 'Todos los Productos', value: null },
    { name: 'Bar', value: 'Bar' },
    { name: 'Cocina', value: 'Cocina' },
    { name: 'Almacén', value: 'Almacén' },
    { name: 'Despensa', value: 'Despensa' },
    { name: 'Limpieza', value: 'Limpieza' },
    { name: 'Oficina', value: 'Oficina' },
  ];

  const fetchProducts = useCallback(async (currentSearchTerm = '', currentCategory = null, currentSupplierId = null) => {
    try {
      setLoading(true);
      const params = { search: currentSearchTerm };
      if (currentCategory) {
        params.category = currentCategory;
      }
      if (currentSupplierId) { // Añadir filtro por proveedor también
        params.supplierId = currentSupplierId;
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
  }, []);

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

  useEffect(() => {
    fetchSuppliersForNav();
  }, [fetchSuppliersForNav]);

  useEffect(() => {
    // Lógica para determinar qué productos cargar en cada vista
    let categoryFilter = selectedCategory;
    let supplierFilter = selectedSupplierId;

    if (currentView === 'bar_products') {
      categoryFilter = 'Bar'; // Forzar categoría 'Bar' para esta vista
      supplierFilter = null; // Reiniciar filtro de proveedor para la vista 'Bar' por ahora
                               // Si quieres filtrar proveedores específicos del bar, habría que ajustar
                               // la lógica aquí o en fetchProducts para aceptar un array de IDs de proveedor.
    } else if (currentView === 'products_to_order' || currentView === 'products') {
      // Las vistas 'products' y 'products_to_order' usan los filtros seleccionados
      // a menos que ya se haya seleccionado una categoría específica
      if (selectedCategory === null && selectedSupplierId === null && currentView === 'products') {
        categoryFilter = null; // Mostrar todos los productos si no hay filtro de categoría ni proveedor
      }
    } else {
      // Para otras vistas como 'history' o 'suppliers', no se cargan productos
      return;
    }
    
    fetchProducts(searchTerm, categoryFilter, supplierFilter);
  }, [currentView, selectedSupplierId, searchTerm, selectedCategory, fetchProducts]);

  const handleProductAdded = (newProduct) => {
    // Al añadir un producto, refrescar la vista actual (con sus filtros)
    if (currentView === 'bar_products') {
      fetchProducts(searchTerm, 'Bar', null); // Refrescar vista de Bar
    } else {
      fetchProducts(searchTerm, selectedCategory, selectedSupplierId); // Refrescar vista general
    }
    setShowProductForm(false);
    setProductToEdit(null);
  };

  const handleProductUpdated = (updatedProduct) => {
    // Al actualizar un producto, refrescar la vista actual (con sus filtros)
    if (currentView === 'bar_products') {
      fetchProducts(searchTerm, 'Bar', null); // Refrescar vista de Bar
    } else {
      fetchProducts(searchTerm, selectedCategory, selectedSupplierId); // Refrescar vista general
    }
    setShowProductForm(false);
    setProductToEdit(null);
  };

  const handleDeleteProduct = async (productId) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este producto?')) {
      try {
        await axios.delete(`${API_BASE_URL}/api/products/${productId}`);
        // Refrescar la vista activa después de eliminar
        if (currentView === 'bar_products') {
          fetchProducts(searchTerm, 'Bar', null);
        } else {
          fetchProducts(searchTerm, selectedCategory, selectedSupplierId);
        }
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
        setEditingCell(null);
        // Refrescar la vista activa en caso de error o valor no válido
        if (currentView === 'bar_products') {
          fetchProducts(searchTerm, 'Bar', null);
        } else {
          fetchProducts(searchTerm, selectedCategory, selectedSupplierId);
        }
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

      // Refrescar la vista activa después de la actualización en línea
      if (currentView === 'bar_products') {
        fetchProducts(searchTerm, 'Bar', null);
      } else {
        fetchProducts(searchTerm, selectedCategory, selectedSupplierId);
      }
      setEditingCell(null);
      setMessage('¡Producto actualizado exitosamente!');
    } catch (err) {
      console.error("Error al actualizar el producto en línea:", err.response ? err.response.data : err.message);
      setError('Error al guardar el cambio. Verifica que el valor sea válido y el backend esté funcionando.');
      // Refrescar la vista activa
      if (currentView === 'bar_products') {
        fetchProducts(searchTerm, 'Bar', null);
      } else {
        fetchProducts(searchTerm, selectedCategory, selectedSupplierId);
      }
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
        // Refrescar la vista activa después de la acción de temporada
        if (currentView === 'bar_products') {
          fetchProducts(searchTerm, 'Bar', null);
        } else {
          fetchProducts(searchTerm, selectedCategory, selectedSupplierId);
        }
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
        // Refrescar la vista activa
        if (currentView === 'bar_products') {
          fetchProducts(searchTerm, 'Bar', null);
        } else {
          fetchProducts(searchTerm, selectedCategory, selectedSupplierId);
        }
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
      // Refrescar la vista activa
      if (currentView === 'bar_products') {
        fetchProducts(searchTerm, 'Bar', null);
      } else {
        fetchProducts(searchTerm, selectedCategory, selectedSupplierId);
      }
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
      // Refrescar la vista activa
      if (currentView === 'bar_products') {
        fetchProducts(searchTerm, 'Bar', null);
      } else {
        fetchProducts(searchTerm, selectedCategory, selectedSupplierId);
      }
      closeDanadoModal();
    } catch (err) {
      console.error("Error al marcar producto como dañado:", err.response ? err.response.data : err.message);
      setError(`Error al marcar como dañado: ${err.response?.data?.error || err.message}`);
    } finally {
      setLoading(false);
      setTimeout(() => { setMessage(''); setError(''); }, 5000);
    }
  };

  // Filtra los productos para mostrar según la vista actual
  const productsToDisplay = products.filter(product => {
    const matchesSearch = searchTerm === '' || 
                          product.referencia_articulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          product.descripcion.toLowerCase().includes(searchTerm.toLowerCase());
    
    let matchesCategory = true;
    if (currentView === 'bar_products') {
      matchesCategory = product.category === 'Bar';
    } else if (selectedCategory !== null) {
      matchesCategory = product.category === selectedCategory;
    }

    let matchesSupplier = true;
    if (currentView !== 'bar_products' && selectedSupplierId !== null) { // Los proveedores solo se filtran en la vista general de productos
      matchesSupplier = product.supplierId === selectedSupplierId;
    }
    
    return matchesSearch && matchesCategory && matchesSupplier;
  });

  const selectedSupplierName = selectedSupplierId
    ? suppliersForNav.find(s => s.id === selectedSupplierId)?.name || 'Desconocido'
    : 'Todos los Productos';

  const productsToOrder = products.filter(product => product.cantidad_solicitada > 0);

  return (
    <div className="App">
      <header className="App-header">
        <h1>Inventario Restaurante</h1>
      </header>

      {error && <p className="error-message">{error}</p>}
      {message && <p className="success-message">{message}</p>}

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

      <div className="print-button-container">
        <button
          onClick={handlePrint}
          className="print-button"
        >
          Imprimir / Guardar PDF
        </button>
      </div>

      <nav className="main-nav">
        <button
          className={currentView === 'products' && !selectedSupplierId && !selectedCategory ? 'nav-button active' : 'nav-button'}
          onClick={() => {
            setCurrentView('products');
            setShowProductForm(false);
            setProductToEdit(null);
            setSelectedSupplierId(null);
            setSelectedCategory(null);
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
            setSelectedCategory('Bar'); // Forzar categoría 'Bar'
            setSearchTerm('');
          }}
        >
          Bar
        </button>

        {/* Botones de Categoría (ahora pueden filtrar dentro de "Todos los Productos") */}
        {categories.filter(cat => cat.value !== null && cat.value !== 'Bar').map(cat => ( // Filtra 'Todos los Productos' y 'Bar' de esta sección
          <button
            key={cat.value}
            className={currentView === 'products' && selectedCategory === cat.value && !selectedSupplierId ? 'nav-button active' : 'nav-button'}
            onClick={() => {
              setCurrentView('products');
              setShowProductForm(false);
              setProductToEdit(null);
              setSelectedSupplierId(null);
              setSelectedCategory(cat.value);
              setSearchTerm('');
            }}
          >
            {cat.name}
          </button>
        ))}

        <button
          className={currentView === 'products_to_order' ? 'nav-button active' : 'nav-button'}
          onClick={() => {
            setCurrentView('products_to_order');
            setShowProductForm(false);
            setProductToEdit(null);
            setSelectedSupplierId(null);
            setSelectedCategory(null);
            setSearchTerm('');
          }}
        >
          Productos Pendientes de Compra
        </button>

        <button
          className={currentView === 'history' ? 'nav-button active' : 'nav-button'}
          onClick={() => {
            setCurrentView('history');
            setShowProductForm(false);
            setProductToEdit(null);
            setSelectedSupplierId(null);
            setSelectedCategory(null);
            setSearchTerm('');
          }}
        >
          Historial de Movimientos
        </button>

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
                setSelectedCategory(null); // Resetear categoría al filtrar por proveedor
                setSearchTerm('');
              }}
            >
              {supplier.name}
            </button>
          ))
        )}

        <button
          className={currentView === 'suppliers' ? 'nav-button active' : 'nav-button'}
          onClick={() => {
            setCurrentView('suppliers');
            setSearchTerm('');
            setSelectedCategory(null);
            setSelectedSupplierId(null); // Resetear proveedor
          }}
        >
          Gestión de Proveedores
        </button>
      </nav>

      <main>
        {/* Renderizado condicional para la vista de Productos General y la vista de Bar */}
        {(currentView === 'products' || currentView === 'bar_products') && (
          <>
            {!showProductForm && (
              <button className="add-product-button" onClick={() => setShowProductForm(true)}>
                Añadir Nuevo {currentView === 'bar_products' ? 'Producto de Bar' : 'Producto'}
              </button>
            )}

            {showProductForm && (
              <ProductForm
                onProductAdded={handleProductAdded}
                productToEdit={productToEdit}
                onProductUpdated={handleProductUpdated}
                onCancelEdit={handleCancelProductEdit}
                suppliers={suppliersForNav}
                categories={categories.filter(cat => cat.value !== null)} // Pasa todas las categorías al formulario
                API_BASE_URL={API_BASE_URL}
                // NUEVA PROP: Pasar la categoría predeterminada si estamos en la vista de Bar
                defaultCategory={currentView === 'bar_products' ? 'Bar' : null}
              />
            )}

            {!showProductForm && (
              <>
                <h2>
                  Lista de Productos
                  {currentView === 'bar_products' ? ' - Bar' : 
                   (selectedCategory ? ` - Categoría: ${categories.find(c => c.value === selectedCategory)?.name || selectedCategory}` : '')}
                  {currentView === 'products' && selectedSupplierId ? ` - Proveedor: ${selectedSupplierName}` : ''}
                  {currentView === 'products' && !selectedCategory && !selectedSupplierId ? ' - Todos' : ''}
                </h2>

                <div className="search-bar-container">
                  <input
                    type="text"
                    placeholder="Buscar por referencia o descripción..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="search-input"
                  />
                </div>

                {loading && !message && !error ? (
                  <p>Cargando productos...</p>
                ) : error ? (
                  <p style={{ color: 'red' }}>{error}</p>
                ) : productsToDisplay.length === 0 ? (
                  <p>No se encontraron productos {searchTerm ? `con el término "${searchTerm}"` : ''}
                  {currentView === 'bar_products' ? ` en la categoría "Bar"` : 
                   (selectedCategory ? ` en la categoría "${selectedCategory}"` : '')}
                  {currentView === 'products' && selectedSupplierId ? ` para ${selectedSupplierName}` : ''}. ¡Añade algunos!</p>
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
                      {productsToDisplay.map((product) => (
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

        {currentView === 'suppliers' && (
          <SupplierList onSupplierChange={fetchSuppliersForNav} API_BASE_URL={API_BASE_URL} />
        )}

        {currentView === 'history' && (
          <InventoryHistory API_BASE_URL={API_BASE_URL} />
        )}
      </main>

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