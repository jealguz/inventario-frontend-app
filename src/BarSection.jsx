// BarSection.jsx
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './BarSection.css'; // Opcional: crea un CSS específico para esta sección

function BarSection({ API_BASE_URL }) {
    const [barSuppliers, setBarSuppliers] = useState([]);
    const [barProducts, setBarProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedBarSupplier, setSelectedBarSupplier] = useState(''); // Cambiado a string vacío para el valor inicial del select

    // Función para obtener proveedores marcados como 'isBarSupplier: true'
    const fetchBarSuppliers = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            // ###############################################################
            // # CAMBIO CRÍTICO: Llamar al backend con el filtro isBarSupplier=true
            // ###############################################################
            const response = await axios.get(`${API_BASE_URL}/api/suppliers`, {
                params: { isBarSupplier: true } // Esto le dice al backend que queremos solo proveedores del bar
            });
            setBarSuppliers(response.data);
            // No seleccionar automáticamente el primero; el usuario elegirá o verá "Todos"
            // setSelectedBarSupplier(''); // Asegurarse de que no hay ninguno seleccionado por defecto
        } catch (err) {
            console.error("Error al obtener proveedores del Bar:", err);
            setError("No se pudieron cargar los proveedores del Bar. Asegúrate de que el backend esté funcionando y la lógica de filtrado sea correcta.");
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL]);

    // Función para obtener productos de la categoría 'Bar' (filtrados por proveedor si se selecciona)
    const fetchBarProducts = useCallback(async (supplierId = null) => {
        try {
            setLoading(true);
            setError(null);
            const params = { category: 'Bar' }; // Siempre filtra por la categoría 'Bar'
            if (supplierId) {
                params.supplierId = supplierId; // Añade filtro por proveedor si se seleccionó
            }
            // ###############################################################
            // # CAMBIO: También se puede añadir el filtro de cantidad_solicitada > 0
            // # para la vista de "Productos Pendientes del Bar" si fuera necesario
            // # (no solicitado explícitamente ahora, pero lo dejo como nota)
            // # Por ahora, trae todos los productos del bar que cumplan el filtro de proveedor.
            // ###############################################################
            const response = await axios.get(`${API_BASE_URL}/api/products`, {
                params: params
            });
            setBarProducts(response.data);
        } catch (err) {
            console.error("Error al obtener productos del Bar:", err);
            setError("No se pudieron cargar los productos del Bar. Asegúrate de que el backend esté funcionando.");
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL]);


    // Efecto para cargar proveedores y productos del bar al inicio y cuando cambia el proveedor seleccionado
    useEffect(() => {
        fetchBarSuppliers(); // Carga los proveedores del bar al montar el componente
    }, [fetchBarSuppliers]);

    useEffect(() => {
        // Carga los productos cuando cambia el proveedor seleccionado
        // selectedBarSupplier puede ser null (si se elige "Todos los Proveedores del Bar") o el ID del proveedor
        const supplierIdToFetch = selectedBarSupplier === '' ? null : parseInt(selectedBarSupplier);
        fetchBarProducts(supplierIdToFetch);
    }, [fetchBarProducts, selectedBarSupplier]);


    if (loading) {
        return <p>Cargando sección del Bar...</p>;
    }

    if (error) {
        return <p style={{ color: 'red' }}>{error}</p>;
    }

    return (
        <div className="bar-section">
            <h2>Inventario y Gestión del Bar</h2>

            <div className="bar-filters">
                <h3>Filtrar por Proveedor del Bar:</h3>
                {barSuppliers.length === 0 && selectedBarSupplier === '' ? (
                    <p>No se encontraron proveedores marcados como 'Proveedores del Bar'.</p>
                ) : (
                    <select
                        value={selectedBarSupplier} // Usar directamente el estado
                        onChange={(e) => {
                            setSelectedBarSupplier(e.target.value); // El valor ya será '' o el ID como string
                        }}
                    >
                        <option value="">Todos los Proveedores del Bar</option>
                        {barSuppliers.map(supplier => (
                            <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                        ))}
                    </select>
                )}
            </div>

            <h3 style={{marginTop: '20px'}}>Productos del Bar ({barProducts.length}):</h3>
            {barProducts.length === 0 ? (
                <p>No hay productos del Bar disponibles {selectedBarSupplier ? `para el proveedor seleccionado` : ''}.</p>
            ) : (
                <table className="inventory-table bar-products-table">
                    <thead>
                        <tr>
                            <th>Ref. Artículo</th>
                            <th>Descripción</th>
                            <th>Unidad</th>
                            <th>Presentación</th>
                            <th>Inventario Actual</th>
                            <th>Cantidad Solicitada</th>
                            <th>Proveedor</th>
                            {/* Puedes añadir más columnas si son relevantes para la vista del bar, ej: Stock Mínimo */}
                        </tr>
                    </thead>
                    <tbody>
                        {barProducts.map(product => (
                            <tr key={product.id} className={product.inventario_actual <= product.stock_minimo ? 'low-stock' : ''}>
                                <td>{product.referencia_articulo}</td>
                                <td>{product.descripcion}</td>
                                <td>{product.unidad}</td>
                                <td>{product.presentacion}</td>
                                <td>{product.inventario_actual}</td>
                                {/* Mostrar la cantidad solicitada con el color rojo si es mayor a 0 */}
                                <td className={product.cantidad_solicitada > 0 ? 'highlight-requested-quantity' : ''}>
                                    {product.cantidad_solicitada}
                                </td>
                                <td>{product.Supplier ? product.Supplier.name : 'N/A'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

export default BarSection;