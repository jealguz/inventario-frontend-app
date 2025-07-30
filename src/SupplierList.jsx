// src/SupplierList.jsx
import React, { useState, useEffect, useCallback } from 'react'; // Añadir useCallback
import axios from 'axios';
import SupplierForm from './SupplierForm'; // <-- IMPORTA EL COMPONENTE SupplierForm
import './SupplierList.css';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function SupplierList({ onSupplierChange }) {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  
  // Estados para controlar el SupplierForm
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [supplierToEdit, setSupplierToEdit] = useState(null); // Almacena el objeto del proveedor a editar

  const fetchSuppliers = useCallback(async () => { // Usar useCallback para estabilidad
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/api/suppliers`);
      setSuppliers(response.data);
      setError(null);
      // Notifica a App.js o al componente padre que la lista de proveedores ha cambiado
      if (onSupplierChange) {
        onSupplierChange();
      }
    } catch (err) {
      console.error("Error al obtener los proveedores:", err);
      setError("No se pudieron cargar los proveedores. Asegúrate de que el backend esté corriendo.");
    } finally {
      setLoading(false);
    }
  }, [onSupplierChange, API_BASE_URL]); // Dependencias para useCallback

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]); // Dependencia del useEffect

  const handleAddClick = () => {
    setSupplierToEdit(null); // Para añadir un nuevo proveedor, no hay objeto a editar
    setShowSupplierForm(true);
    setMessage('');
    setError('');
  };

  const handleEditClick = (supplier) => {
    setSupplierToEdit(supplier); // Pasa el proveedor completo para editar
    setShowSupplierForm(true);
    setMessage('');
    setError('');
  };

  const handleDeleteSupplier = async (supplierId) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este proveedor? Esto también desvinculará los productos asociados.')) {
      setMessage('');
      setError('');
      try {
        await axios.delete(`${API_BASE_URL}/api/suppliers/${supplierId}`);
        setMessage('Proveedor eliminado con éxito!');
        fetchSuppliers(); // Recarga la lista
      } catch (err) {
        console.error("Error al eliminar el proveedor:", err.response ? err.response.data : err.message);
        setError(err.response && err.response.data && err.response.data.error
                      ? err.response.data.error
                      : 'Error al eliminar el proveedor.');
      } finally {
        setTimeout(() => {
          setMessage('');
          setError('');
        }, 3000);
      }
    }
  };

  const handleSupplierFormSuccess = () => {
    // Se llama cuando un proveedor es añadido o actualizado en SupplierForm
    setShowSupplierForm(false); // Cierra el formulario
    setSupplierToEdit(null); // Limpia el proveedor a editar
    fetchSuppliers(); // Recarga la lista para ver los cambios
    setMessage('Operación de proveedor completada con éxito!'); // Mensaje general
    setTimeout(() => setMessage(''), 3000); // Limpia el mensaje
  };

  const handleCancelForm = () => {
    setShowSupplierForm(false);
    setSupplierToEdit(null);
    setMessage('');
    setError('');
  };

  return (
    <div className="supplier-list-container">
      <h3>Gestión de Proveedores</h3>

      {/* Botón para añadir nuevo proveedor */}
      {!showSupplierForm && (
        <button onClick={handleAddClick} className="add-new-supplier-button">Añadir Nuevo Proveedor</button>
      )}

      {/* Renderiza SupplierForm si showSupplierForm es true */}
      {showSupplierForm && (
        <SupplierForm
          API_BASE_URL={API_BASE_URL} // Si SupplierForm lo necesita como prop
          onSupplierAdded={handleSupplierFormSuccess}
          onSupplierUpdated={handleSupplierFormSuccess}
          supplierToEdit={supplierToEdit}
          onCancelEdit={handleCancelForm}
        />
      )}

      {/* Muestra mensajes de éxito/error */}
      {message && <p className="success-message">{message}</p>}
      {error && <p className="error-message">{error}</p>}

      {/* Lista de Proveedores (se oculta si el formulario está visible) */}
      {!showSupplierForm && (
        <>
          {loading ? (
            <p>Cargando proveedores...</p>
          ) : error ? (
            <p style={{ color: 'red' }}>{error}</p>
          ) : suppliers.length === 0 ? (
            <p>No hay proveedores registrados. ¡Añade uno!</p>
          ) : (
            <table className="supplier-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Contacto</th>
                  <th>Es Bar</th> {/* <-- AÑADIDO: Columna para isBarSupplier */}
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map((supplier) => (
                  <tr key={supplier.id}>
                    <td>{supplier.id}</td>
                    <td>{supplier.name}</td>
                    <td>{supplier.contact_info}</td> {/* Asegúrate que sea contact_info */}
                    <td>{supplier.isBarSupplier ? 'Sí' : 'No'}</td> {/* <-- AÑADIDO: Muestra el valor */}
                    <td>
                      <button className="action-button edit-button" onClick={() => handleEditClick(supplier)}>Editar</button>
                      <button className="action-button delete-button" onClick={() => handleDeleteSupplier(supplier.id)}>Eliminar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}

export default SupplierList;