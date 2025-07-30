import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './ProductForm.css';

// AJUSTE CLAVE: Añadir 'categories' a las props desestructuradas.
// 'categories' es la lista de categorías que este componente espera recibir del padre.
function ProductForm({ onProductAdded, productToEdit, onProductUpdated, onCancelEdit, API_BASE_URL, categories, defaultCategory }) {
  const initialFormState = {
    referencia_articulo: '',
    descripcion: '',
    unidad: '',
    presentacion: '',
    category: defaultCategory || '', // Usa defaultCategory si está presente al inicializar
    stock_minimo_base: 0,
    stock_minimo: 0,
    stock_maximo: 0,
    inventario_actual: 0,
    cantidad_solicitada: 0,
    supplierId: '',
  };

  const [formData, setFormData] = useState(initialFormState);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [suppliers, setSuppliers] = useState([]);
  const [suppliersLoading, setSuppliersLoading] = useState(true);
  const [suppliersError, setSuppliersError] = useState(null);

  useEffect(() => {
    let currentData = productToEdit
      ? {
          ...productToEdit,
          supplierId: productToEdit.supplierId || '',
          stock_minimo_base: productToEdit.stock_minimo_base || productToEdit.stock_minimo || 0,
          category: productToEdit.category || '', // Rellenar categoría al editar
        }
      : {
          ...initialFormState,
          category: defaultCategory || initialFormState.category, // Si no se está editando, usar defaultCategory
        };

    setFormData(currentData);
  }, [productToEdit, defaultCategory]); // Añadir defaultCategory como dependencia

  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        setSuppliersLoading(true);
        const response = await axios.get(`${API_BASE_URL}/api/suppliers`);
        setSuppliers(response.data);
      } catch (err) {
        console.error("Error al obtener los proveedores para el formulario:", err);
        setSuppliersError("No se pudieron cargar los proveedores.");
      } finally {
        setSuppliersLoading(false);
      }
    };
    if (API_BASE_URL) {
      fetchSuppliers();
    }
  }, [API_BASE_URL]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    let newFormData = { ...formData, [name]: value };

    if (name === 'stock_minimo' || name === 'inventario_actual') {
      newFormData[name] = parseInt(value) || 0;
    }

    if (name === 'stock_minimo' && !productToEdit) {
      newFormData.stock_minimo_base = newFormData.stock_minimo;
    }

    const currentStockMinimo = (name === 'stock_minimo' ? (parseInt(value) || 0) : newFormData.stock_minimo);
    const currentInventarioActual = (name === 'inventario_actual' ? (parseInt(value) || 0) : newFormData.inventario_actual);

    newFormData.stock_maximo = Math.ceil(currentStockMinimo * 1.30);
    newFormData.cantidad_solicitada = Math.max(0, newFormData.stock_maximo - currentInventarioActual);

    setFormData(newFormData);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (!formData.supplierId) {
      setError('Por favor, selecciona un proveedor.');
      return;
    }
    if (!formData.category) {
      setError('Por favor, selecciona una categoría.');
      return;
    }

    try {
      const dataToSend = { ...formData };
      if (dataToSend.Supplier) {
        delete dataToSend.Supplier;
      }
      if (!productToEdit && dataToSend.id) {
        delete dataToSend.id;
      }

      let response;
      if (productToEdit) {
        response = await axios.put(`${API_BASE_URL}/api/products/${productToEdit.id}`, dataToSend);
        if (onProductUpdated) onProductUpdated(response.data);
        setMessage('Producto actualizado con éxito!');
      } else {
        response = await axios.post(`${API_BASE_URL}/api/products`, dataToSend);
        if (onProductAdded) onProductAdded(response.data);
        setMessage('Producto añadido con éxito!');
        // Reiniciar el formulario después de añadir, pero mantener la defaultCategory si aplica
        setFormData(prev => ({
          ...initialFormState,
          category: defaultCategory || initialFormState.category // Mantener la categoría predeterminada
        }));
      }
      console.log('Respuesta de la API:', response.data);
    } catch (err) {
      console.error("Error al guardar el producto:", err.response ? err.response.data : err.message);
      setError(err.response && err.response.data && err.response.data.error
        ? err.response.data.error
        : 'Error al guardar el producto.');
    } finally {
      setTimeout(() => {
        setMessage('');
        setError('');
      }, 3000);
    }
  };

  return (
    <div className="product-form-container">
      <h3>{productToEdit ? 'Editar Producto' : 'Añadir Nuevo Producto'}</h3>
      <form onSubmit={handleSubmit} className="product-form">
        <div className="form-group">
          <label htmlFor="referencia_articulo">Ref. Artículo:</label>
          <input
            type="text"
            id="referencia_articulo"
            name="referencia_articulo"
            value={formData.referencia_articulo}
            onChange={handleChange}
            required
            disabled={!!productToEdit}
          />
        </div>

        <div className="form-group">
          <label htmlFor="descripcion">Descripción:</label>
          <input
            type="text"
            id="descripcion"
            name="descripcion"
            value={formData.descripcion}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="unidad">Unidad:</label>
          <input
            type="text"
            id="unidad"
            name="unidad"
            value={formData.unidad}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="presentacion">Presentación:</label>
          <input
            type="text"
            id="presentacion"
            name="presentacion"
            value={formData.presentacion}
            onChange={handleChange}
            required
          />
        </div>

        {/* CAMBIOS CLAVE: Campo de selección de categoría */}
        <div className="form-group">
          <label htmlFor="category">Categoría:</label>
          <select
            id="category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            required
            //disabled={!!defaultCategory && !productToEdit} // Deshabilita si hay defaultCategory y no se está editando
          >
            {/* Opción predeterminada para cuando no hay una categoría por defecto */}
            {!defaultCategory && <option value="">Selecciona una categoría</option>}
            
            {/* Lógica para mostrar categorías:
                - Si hay una defaultCategory Y NO se está editando un producto,
                  solo muestra la opción de la defaultCategory.
                - De lo contrario, mapea TODAS las categorías pasadas por prop.
                IMPORTANTE: 'categories' debe ser un array, incluso vacío.
            */}
            {defaultCategory && !productToEdit ? (
              <option value={defaultCategory}>
                {/* Busca el nombre de la categoría por su valor, si existe. Si no, muestra el valor. */}
                {categories.find(c => c.value === defaultCategory)?.name || defaultCategory}
              </option>
            ) : (
              // Aseguramos que 'categories' es un array antes de mapear.
              // Si 'categories' es undefined o null, esto causaría el error.
              // Por eso, es CRUCIAL que el componente padre pase un array (incluso vacío) aquí.
              categories && Array.isArray(categories) && categories.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.name}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="stock_minimo">Stock Mínimo:</label>
          <input
            type="number"
            id="stock_minimo"
            name="stock_minimo"
            value={formData.stock_minimo}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="stock_maximo">Stock Máximo:</label>
          <input
            type="number"
            id="stock_maximo"
            name="stock_maximo"
            value={formData.stock_maximo}
            readOnly
            style={{ backgroundColor: '#e9ecef', cursor: 'not-allowed' }}
          />
        </div>

        <div className="form-group">
          <label htmlFor="inventario_actual">Inventario Actual:</label>
          <input
            type="number"
            id="inventario_actual"
            name="inventario_actual"
            value={formData.inventario_actual}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="cantidad_solicitada">Cantidad Solicitada:</label>
          <input
            type="number"
            id="cantidad_solicitada"
            name="cantidad_solicitada"
            value={formData.cantidad_solicitada}
            readOnly
            style={{ backgroundColor: '#e9ecef', cursor: 'not-allowed' }}
          />
        </div>

        <div className="form-group">
          <label htmlFor="supplierId">Proveedor:</label>
          {suppliersLoading ? (
            <p>Cargando proveedores...</p>
          ) : suppliersError ? (
            <p style={{ color: 'red' }}>{suppliersError}</p>
          ) : suppliers.length === 0 ? (
            <p style={{ color: 'orange' }}>No hay proveedores registrados. Por favor, añade uno primero.</p>
          ) : (
            <select
              id="supplierId"
              name="supplierId"
              value={formData.supplierId}
              onChange={handleChange}
              required
            >
              <option value="">Selecciona un proveedor</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <button type="submit" className="submit-button">
          {productToEdit ? 'Actualizar Producto' : 'Añadir Producto'}
        </button>
        {productToEdit && (
          <button type="button" onClick={onCancelEdit} className="cancel-button">
            Cancelar Edición
          </button>
        )}

        {message && <p className="success-message">{message}</p>}
        {error && <p className="error-message">{error}</p>}
      </form>
    </div>
  );
}

export default ProductForm;