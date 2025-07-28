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
  const [currentView, setCurrentView] = useState('products');
  const [editingCell, setEditingCell] = useState(null);
  const [tempCellValue, setTempCellValue] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null); // NUEVO ESTADO PARA LA CATEGORÍA

  const [suppliersForNav, setSuppliersForNav] = useState([]);
  const [suppliersNavLoading, setSuppliersNavLoading] = useState(true);
  const [suppliersNavError, setSuppliersNavError] = useState(null);
  const [selectedSupplierId, setSelectedSupplierId] = useState(null);
  const [message, setMessage] = useState('');

  // ESTADOS PARA LOS NUEVOS MODALES
  const [showBajaModal, setShowBajaModal] = useState(false);
  const [showDanadoModal, setShowDanadoModal] = useState(false);
  const [selectedProductForAction, setSelectedProductForAction] = useState(null); // Producto para dar de baja/dañado
  const [actionQuantity, setActionQuantity] = useState(''); // Cantidad para baja o dañado
  const [actionDescription, setActionDescription] = useState(''); // Descripción para baja o dañado

  // Definir las categorías disponibles (puedes cargarlas dinámicamente desde el backend si las tienes en una tabla)
  const categories = [
    { name: 'Todos los Productos', value: null }, // Para la navegación general
    { name: 'Bar', value: 'Bar' },
    { name: 'Cocina', value: 'Cocina' },
    { name: 'Almacén', value: 'Almacén' },
    { name: 'Despensa', value: 'Despensa' },
    { name: 'Limpieza', value: 'Limpieza' },
    { name: 'Oficina', value: 'Oficina' },
    // Agrega más categorías según necesites
  ];

  const fetchProducts = useCallback(async (currentSearchTerm = '', currentCategory = null) => {
    try {
      setLoading(true);
      const params = { search: currentSearchTerm };
      if (currentCategory) {
        params.category = currentCategory;
      }
      const response = await axios.get(`${API_BASE_URL}/api/products`, {
        params: params // Ahora incluye el parámetro de categoría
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
    if (currentView === 'products' || currentView === 'products_to_order') {
      // Pasa el searchTerm Y selectedCategory a fetchProducts
      fetchProducts(searchTerm, selectedCategory);
    }
  }, [currentView, selectedSupplierId, searchTerm, selectedCategory, fetchProducts]); // Añade selectedCategory como dependencia

  const handleProductAdded = (newProduct) => {
    fetchProducts(searchTerm, selectedCategory); // Refrescar con la categoría actual
    setShowProductForm(false);
    setProductToEdit(null);
  };

  const handleProductUpdated = (updatedProduct) => {
    fetchProducts(searchTerm, selectedCategory); // Refrescar con la categoría actual
    setShowProductForm(false);
    setProductToEdit(null);
  };

  const handleDeleteProduct = async (productId) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este producto?')) {
      try {
        await axios.delete(`${API_BASE_URL}/api/products/${productId}`);
        fetchProducts(searchTerm, selectedCategory); // Refrescar con la categoría actual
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
        fetchProducts(searchTerm, selectedCategory); // Refrescar con la categoría actual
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

      fetchProducts(searchTerm, selectedCategory); // Refrescar con la categoría actual
      setEditingCell(null);
      setMessage('¡Producto actualizado exitosamente!');
    } catch (err) {
      console.error("Error al actualizar el producto en línea:", err.response ? err.response.data : err.message);
      setError('Error al guardar el cambio. Verifica que el valor sea válido y el backend esté funcionando.');
      fetchProducts(searchTerm, selectedCategory); // Refrescar con la categoría actual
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
        await fetchProducts(searchTerm, selectedCategory); // Refrescar con la categoría actual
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
        await fetchProducts(searchTerm, selectedCategory); // Refrescar con la categoría actual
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

  // Lógica para los modales de "Dar de Baja" y "Producto Dañado"
  const openBajaModal = (product) => {
    setSelectedProductForAction(product);
    setActionQuantity(''); // Reset quantity
    setActionDescription(''); // Reset description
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
      fetchProducts(searchTerm, selectedCategory); // Refrescar con la categoría actual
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
    setActionQuantity(''); // Reset quantity
    setActionDescription(''); // Reset description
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
      fetchProducts(searchTerm, selectedCategory); // Refrescar con la categoría actual
      closeDanadoModal();
    } catch (err) {
      console.error("Error al marcar producto como dañado:", err.response ? err.response.data : err.message);
      setError(`Error al marcar como dañado: ${err.response?.data?.error || err.message}`);
    } finally {
      setLoading(false);
      setTimeout(() => { setMessage(''); setError(''); }, 5000);
    }
  };


  // Filtra los productos basados en el proveedor seleccionado Y la categoría
  const productsToDisplay = products.filter(product => {
    const matchesSupplier = selectedSupplierId === null || product.supplierId === selectedSupplierId;
    const matchesCategory = selectedCategory === null || product.category === selectedCategory;
    return matchesSupplier && matchesCategory;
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
          // Activo si no hay proveedor ni categoría seleccionada
          className={currentView === 'products' && !selectedSupplierId && !selectedCategory ? 'nav-button active' : 'nav-button'}
          onClick={() => {
            setCurrentView('products');
            setShowProductForm(false);
            setProductToEdit(null);
            setSelectedSupplierId(null);
            setSelectedCategory(null); // Resetear categoría
            setSearchTerm('');
          }}
        >
          Todos los Productos
        </button>

        {/* NUEVOS BOTONES DE CATEGORÍA */}
        {categories.filter(cat => cat.value !== null).map(cat => ( // Filtra 'Todos los Productos' de esta sección
          <button
            key={cat.value}
            className={currentView === 'products' && selectedCategory === cat.value && !selectedSupplierId ? 'nav-button active' : 'nav-button'}
            onClick={() => {
              setCurrentView('products');
              setShowProductForm(false);
              setProductToEdit(null);
              setSelectedSupplierId(null); // Asegúrate de que no haya filtro de proveedor activo
              setSelectedCategory(cat.value); // Establecer la categoría seleccionada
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
            setSelectedCategory(null); // Resetear categoría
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
            setSelectedCategory(null); // Resetear categoría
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
          suppliersForNav.map(supplier => (
            <button
              key={supplier.id}
              className={currentView === 'products' && selectedSupplierId === supplier.id ? 'nav-button active' : 'nav-button'}
              onClick={() => {
                setCurrentView('products');
                setShowProductForm(false);
                setProductToEdit(null);
                setSelectedSupplierId(supplier.id);
                setSelectedCategory(null); // Asegúrate de que no haya filtro de categoría activo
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
            setSelectedCategory(null); // Resetear categoría
          }}
        >
          Gestión de Proveedores
        </button>
      </nav>

      <main>
        {currentView === 'products' && (
          <>
            {!showProductForm && (
              <button className="add-product-button" onClick={() => setShowProductForm(true)}>
                Añadir Nuevo Producto
              </button>
            )}

            {showProductForm && (
              <ProductForm
                onProductAdded={handleProductAdded}
                productToEdit={productToEdit}
                onProductUpdated={handleProductUpdated}
                onCancelEdit={handleCancelProductEdit}
                suppliers={suppliersForNav}
                categories={categories.filter(cat => cat.value !== null)} // Pasa solo las categorías reales al formulario
                API_BASE_URL={API_BASE_URL}
              />
            )}

            {!showProductForm && (
              <>
                <h2>
                  Lista de Productos
                  {selectedCategory ? ` - Categoría: ${categories.find(c => c.value === selectedCategory)?.name || selectedCategory}` : ''}
                  {selectedSupplierId ? ` - Proveedor: ${selectedSupplierName}` : ''}
                  {!selectedCategory && !selectedSupplierId ? ' - Todos' : ''}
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
                  <p>No se encontraron productos {searchTerm ? `con el término "${searchTerm}"` : ''}{selectedSupplierId ? ` para ${selectedSupplierName}` : ''}{selectedCategory ? ` en la categoría "${selectedCategory}"` : ''}. ¡Añade algunos!</p>
                ) : (
                  <table className="inventory-table">
                    <thead>
                      <tr>
                        <th>Ref. Artículo</th>
                        <th>Descripción</th>
                        <th>Unidad</th>
                        <th>Presentación</th>
                        <th>Categoría</th> {/* NUEVA COLUMNA */}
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
                          <td>{product.category}</td> {/* MOSTRAR CATEGORÍA */}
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
                            {/* NUEVOS BOTONES PARA MODALES */}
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
                    <th>Categoría</th> {/* NUEVA COLUMNA */}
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
                      <td>{product.category}</td> {/* MOSTRAR CATEGORÍA */}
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