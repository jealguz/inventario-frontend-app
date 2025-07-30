// src/SupplierForm.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './SupplierForm.css';

// ¡LÍNEA CLAVE AJUSTADA! Define la URL base de tu API aquí.
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function SupplierForm({ onSupplierAdded, supplierToEdit, onSupplierUpdated, onCancelEdit }) {
  const initialFormState = {
    name: '',
    contact_info: '',
    isBarSupplier: false, // <-- AÑADIDO: Nuevo campo para el estado inicial
  };

  // Ajusta la inicialización del estado: si hay supplierToEdit, usa sus datos, de lo contrario, usa initialFormState
  const [formData, setFormData] = useState(supplierToEdit || initialFormState);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Efecto para actualizar el formulario cuando 'supplierToEdit' cambia (para modo edición)
  useEffect(() => {
    if (supplierToEdit) {
      // Al editar, asegúrate de que isBarSupplier se cargue correctamente
      setFormData({
        name: supplierToEdit.name || '',
        contact_info: supplierToEdit.contact_info || '',
        isBarSupplier: supplierToEdit.isBarSupplier || false, // Asegura que se inicialice a false si es undefined/null
      });
    } else {
      setFormData(initialFormState); // Reinicia el formulario para un nuevo proveedor
    }
    // Limpia mensajes al cambiar de modo
    setMessage('');
    setError('');
  }, [supplierToEdit]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prevData => ({
      ...prevData,
      // Si el input es un checkbox, usa 'checked'; de lo contrario, usa 'value'
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    // Validación básica
    if (!formData.name.trim()) {
      setError('El nombre del proveedor es requerido.');
      return;
    }

    try {
      let response;
      if (supplierToEdit) {
        // Enviar todos los datos del formulario, incluyendo isBarSupplier
        response = await axios.put(`${API_BASE_URL}/api/suppliers/${supplierToEdit.id}`, formData);
        if (onSupplierUpdated) onSupplierUpdated(response.data);
        setMessage('Proveedor actualizado con éxito!');
      } else {
        // Enviar todos los datos del formulario, incluyendo isBarSupplier
        response = await axios.post(`${API_BASE_URL}/api/suppliers`, formData);
        if (onSupplierAdded) onSupplierAdded(response.data);
        setMessage('Proveedor añadido con éxito!');
        setFormData(initialFormState); // Limpiar el formulario después de añadir
      }
      console.log('Respuesta de la API:', response.data);
    } catch (err) {
      console.error("Error al guardar el proveedor:", err.response ? err.response.data : err.message);
      setError(err.response && err.response.data && err.response.data.error
                      ? err.response.data.error
                      : 'Error al guardar el proveedor.');
    } finally {
      setTimeout(() => {
        setMessage('');
        setError('');
      }, 3000);
    }
  };

  return (
    <div className="supplier-form-container">
      <h3>{supplierToEdit ? 'Editar Proveedor' : 'Añadir Nuevo Proveedor'}</h3>
      <form onSubmit={handleSubmit} className="supplier-form">
        <div className="form-group">
          <label htmlFor="name">Nombre del Proveedor:</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="contact_info">Información de Contacto:</label>
          <input
            type="text"
            id="contact_info"
            name="contact_info"
            value={formData.contact_info || ''}
            onChange={handleChange}
          />
        </div>

        {/* NUEVO CAMPO: Checkbox para isBarSupplier */}
        <div className="form-group checkbox-group">
          <input
            type="checkbox"
            id="isBarSupplier"
            name="isBarSupplier"
            checked={formData.isBarSupplier} // Controlado por el estado
            onChange={handleChange} // Manejado por handleChange
          />
          <label htmlFor="isBarSupplier">Es proveedor del Bar</label>
        </div>

        <button type="submit" className="submit-button">
          {supplierToEdit ? 'Actualizar Proveedor' : 'Añadir Proveedor'}
        </button>
        {supplierToEdit && (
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

export default SupplierForm;