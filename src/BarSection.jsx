import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './BarSection.css'; // Asegúrate de tener un archivo CSS para BarSection si es necesario

function BarSection({ API_BASE_URL, fetchProductsApp }) {
  const [barProducts, setBarProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [suppliersForBarNav, setSuppliersForBarNav] = useState([]);
  const [selectedBarSupplierId, setSelectedBarSupplierId] = useState(''); // Cambiado a string vacío para el valor inicial del select
  const [message, setMessage] = useState('');

  const [editingCell, setEditingCell] = useState(null);
  const [tempCellValue, setTempCellValue] = useState('');

  const [showBajaModal, setShowBajaModal] = useState(false);
  const [showDanadoModal, setShowDanadoModal] = useState(false);
  const [selectedProductForAction, setSelectedProductForAction] = useState(null);
  const [actionQuantity, setActionQuantity] = useState('');
  const [actionDescription, setActionDescription] = useState('');

  const fetchBarProducts = useCallback(async (currentSearchTerm = '', supplierFilter = null) => {
    try {
      setLoading(true);
      const params = { category: 'Bar', search: currentSearchTerm };
      if (supplierFilter && supplierFilter !== '') { // Asegúrate de no enviar el filtro si es '' (Todos)
        params.supplierId = supplierFilter;
      }
      const response = await axios.get(`${API_BASE_URL}/api/products`, {
        params: params
      });
      setBarProducts(response.data);
      setError(null);
    } catch (err) {
      console.error("Error al obtener productos del bar:", err);
      setError("No se pudieron cargar los productos del bar. Asegúrate de que el backend esté corriendo.");
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL]);

  const fetchBarSuppliers = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/suppliers`);
      // Filtra proveedores que son específicamente de bar (isBarSupplier === true o 1)
      const barSuppliers = response.data.filter(supplier => supplier.isBarSupplier === true || supplier.isBarSupplier === 1);
      setSuppliersForBarNav(barSuppliers);
    } catch (err) {
      console.error("Error al obtener proveedores del bar:", err);
    }
  }, [API_BASE_URL]);

  useEffect(() => {
    fetchBarSuppliers();
  }, [fetchBarSuppliers]);

  useEffect(() => {
    // Cuando selectedBarSupplierId cambia, reinicia la búsqueda y el estado de edición
    fetchBarProducts(searchTerm, selectedBarSupplierId);
    setEditingCell(null);
    setTempCellValue('');
  }, [searchTerm, selectedBarSupplierId, fetchBarProducts]);

  // Lógica de edición en línea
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
        return;
      }

      const productToUpdate = barProducts.find(p => p.id === productId);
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

      await fetchBarProducts(searchTerm, selectedBarSupplierId);
      setEditingCell(null);
      setMessage('¡Producto del Bar actualizado exitosamente!');
    } catch (err) {
      console.error("Error al actualizar el producto del bar en línea:", err.response ? err.response.data : err.message);
      setError('Error al guardar el cambio. Verifica que el valor sea válido y el backend esté funcionando.');
      await fetchBarProducts(searchTerm, selectedBarSupplierId);
      setEditingCell(null);
    } finally {
      setTimeout(() => { setMessage(''); setError(''); }, 5000);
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
      setTempCellValue(barProducts.find(p => p.id === productId)?.[fieldName] || '');
    }
  };

  // Funciones de acciones (Eliminar, Baja, Dañado)
  const handleDeleteProduct = async (productId) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este producto?')) {
      try {
        await axios.delete(`${API_BASE_URL}/api/products/${productId}`);
        await fetchBarProducts(searchTerm, selectedBarSupplierId);
        setMessage(`Producto con ID ${productId} eliminado del Bar.`);
      } catch (err) {
        console.error("Error al eliminar el producto del bar:", err.response ? err.response.data : err.message);
        setError('Error al eliminar el producto del Bar.');
      } finally {
        setTimeout(() => { setMessage(''); setError(''); }, 5000);
      }
    }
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
      setMessage(`¡${quantity} unidades de "${selectedProductForAction.descripcion}" dadas de baja en el Bar!`);
      await fetchBarProducts(searchTerm, selectedBarSupplierId);
      closeBajaModal();
    } catch (err) {
      console.error("Error al dar de baja el producto del bar:", err.response ? err.response.data : err.message);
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
      setMessage(`¡${quantity} unidades de "${selectedProductForAction.descripcion}" marcadas como dañadas y dadas de baja en el Bar!`);
      await fetchBarProducts(searchTerm, selectedBarSupplierId);
      closeDanadoModal();
    } catch (err) {
      console.error("Error al marcar producto como dañado en el bar:", err.response ? err.response.data : err.message);
      setError(`Error al marcar como dañado: ${err.response?.data?.error || err.message}`);
    } finally {
      setLoading(false);
      setTimeout(() => { setMessage(''); setError(''); }, 5000);
    }
  };

  const productsToDisplay = barProducts.filter(product => {
    const matchesSearch = searchTerm === '' ||
      product.referencia_articulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.descripcion.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const selectedSupplierName = selectedBarSupplierId
    ? suppliersForBarNav.find(s => s.id === parseInt(selectedBarSupplierId))?.name || 'Desconocido'
    : 'Todos los Proveedores del Bar';

  return (
    <div className="bar-section-container">
      <h2>Inventario y Gestión del Bar</h2>

      {error && <p className="error-message">{error}</p>}
      {message && <p className="success-message">{message}</p>}

      <div className="filter-bar">
        <label htmlFor="bar-supplier-select">Filtrar por Proveedor del Bar:</label>
        <select
          id="bar-supplier-select"
          value={selectedBarSupplierId}
          onChange={(e) => {
            setSelectedBarSupplierId(e.target.value);
            setSearchTerm(''); // Limpiar búsqueda al cambiar de proveedor
          }}
          className="supplier-select"
        >
          <option value="">Todos los Proveedores del Bar</option>
          {suppliersForBarNav.map(supplier => (
            <option key={supplier.id} value={supplier.id}>
              {supplier.name}
            </option>
          ))}
        </select>
      </div>

      <h3>Lista de Productos del Bar - {selectedSupplierName}</h3>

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
        <p>Cargando productos del bar...</p>
      ) : productsToDisplay.length === 0 ? (
        <p>No se encontraron productos de la categoría 'Bar' {searchTerm ? `con el término "${searchTerm}"` : ''}{selectedBarSupplierId ? ` para ${selectedSupplierName}` : ''}.</p>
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
                  {/* Botones de acción con funcionalidad */}
                  <button className="action-button edit-button" /* onClick={() => handleEditProduct(product)} */>Editar</button>
                  <button className="action-button delete-button" onClick={() => handleDeleteProduct(product.id)}>Eliminar</button>
                  <button className="action-button baja-button" onClick={() => openBajaModal(product)}>Baja</button>
                  <button className="action-button danado-button" onClick={() => openDanadoModal(product)}>Dañado</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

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

export default BarSection;