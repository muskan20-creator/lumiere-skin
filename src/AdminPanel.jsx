import React, { useEffect, useState } from "react";
import {
    collectionGroup,
    onSnapshot,
    updateDoc,
    doc
} from "firebase/firestore";

import { db } from "./firebase";
import ProductManagement from "./ProductManagement.jsx";

function AdminPanel() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updatingOrder, setUpdatingOrder] = useState(null);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [activePage, setActivePage] = useState("dashboard");

    useEffect(() => {
        const ordersQuery = collectionGroup(db, "orders");

        const unsubscribe = onSnapshot(
            ordersQuery,
            (snapshot) => {
                const orderList = snapshot.docs.map((item) => ({
                    id: item.id,
                    userId: item.ref.parent.parent.id,
                    ...item.data()
                }));

                orderList.sort((a, b) => {
                    const dateA = a.createdAt?.toDate?.() || new Date(0);
                    const dateB = b.createdAt?.toDate?.() || new Date(0);

                    return dateB - dateA;
                });

                setOrders(orderList);
                setLoading(false);
            },
            (error) => {
                console.error("Admin orders error:", error);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, []);

    const changeOrderStatus = async (order, newStatus) => {
        try {
            setUpdatingOrder(order.id);

            await updateDoc(
                doc(db, "users", order.userId, "orders", order.id),
                { status: newStatus }
            );

        } catch (error) {
            console.error("Status update failed:", error);
            alert("Order status could not be updated.");
        } finally {
            setUpdatingOrder(null);
        }
    };

    const totalSales = orders.reduce(
        (sum, order) => sum + (Number(order.total) || 0),
        0
    );

    const pendingOrders = orders.filter(
        (order) => order.status === "Pending"
    ).length;

    const orderOverview = [
        {
            status: "Pending",
            count: orders.filter(
                (order) => order.status === "Pending"
            ).length
        },
        {
            status: "Processing",
            count: orders.filter(
                (order) => order.status === "Processing"
            ).length
        },
        {
            status: "Shipped",
            count: orders.filter(
                (order) => order.status === "Shipped"
            ).length
        },
        {
            status: "Delivered",
            count: orders.filter(
                (order) => order.status === "Delivered"
            ).length
        }
    ];

    const totalCustomers = new Set(
        orders.map((order) => order.userId)
    ).size;

    const completedRevenue = orders
        .filter((order) => order.status === "Delivered")
        .reduce((sum, order) => sum + (Number(order.total) || 0), 0);

    const monthlyRevenue = {};

    orders
        .filter((order) => order.status === "Delivered")
        .forEach((order) => {
            const date = order.createdAt?.toDate?.();

            if (date) {
                const month = date.toLocaleString("en-US", {
                    month: "short",
                    year: "numeric"
                });

                monthlyRevenue[month] =
                    (monthlyRevenue[month] || 0) +
                    (Number(order.total) || 0);
            }
        });

    const revenueChartData = Object.entries(monthlyRevenue).map(
        ([month, revenue]) => ({
            month,
            revenue
        })
    );

    const filteredOrders = orders.filter((order) => {
        const search = searchTerm.toLowerCase();

        const matchesSearch =
            (order.customerName || "").toLowerCase().includes(search) ||
            (order.email || "").toLowerCase().includes(search) ||
            (order.orderNumber || "").toLowerCase().includes(search) ||
            (order.phone || "").toLowerCase().includes(search);

        const matchesStatus =
            statusFilter === "All" ||
            (order.status || "Pending") === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const getUserId = (order) => {
        return order.userId;
    };

    return (
        <div className="admin-panel">
            <div className="admin-header">
                <div>
                    <span> LUMIÈRE SKIN </span>
                    <h1>Admin Dashboard</h1>
                    <p>Manage your store and customer orders.</p>
                </div>
            </div>

            <div className="admin-navigation">
                <button
                    className={activePage === "dashboard" ? "active" : ""}
                    onClick={() => setActivePage("dashboard")}
                >
                    Dashboard
                </button>

                <button
                    className={activePage === "products" ? "active" : ""}
                    onClick={() => setActivePage("products")}>
                    Product Management
                </button>

                <button
                    className={activePage === "orders" ? "active" : ""}
                    onClick={() => setActivePage("orders")}>
                    Customer Orders
                </button>
            </div>
            {activePage !== "dashboard" && (
                <button
                    className="admin-back-button"
                    onClick={() => setActivePage("dashboard")}
                >
                    ← Back to Dashboard
                </button>
            )}
            {activePage === "dashboard" && (
                <div>
                    <div className="admin-stats">
                        <div className="admin-stat-card">
                            <span>Total Orders</span>
                            <h2>{orders.length}</h2>

                        </div>

                        <div className="admin-stat-card">
                            <span>Total Sales</span>
                            <h2>Rs. {totalSales.toLocaleString()}</h2>
                        </div>

                        <div className="admin-stat-card">
                            <span>Pending Orders</span>
                            <h2>{pendingOrders}</h2>
                        </div>
                        <div className="admin-stat-card">
                            <span>Total Customers</span>
                            <h2>{totalCustomers}</h2>
                        </div>

                        <div className="admin-stat-card">
                            <span>Completed Revenue</span>
                            <h2>Rs. {completedRevenue.toLocaleString()}</h2>
                        </div>
                    </div>

                    <div className="admin-revenue-section">
                        <h2>Monthly Revenue</h2>
                        <p>Revenue from delivered orders</p>

                        {revenueChartData.length === 0 ? (
                            <p>No completed revenue data available yet.</p>
                        ) : (
                            <div className="revenue-chart">
                                {revenueChartData.map((item) => (
                                    <div className="revenue-bar-item" key={item.month}>
                                        <span className="revenue-amount">
                                            Rs. {item.revenue.toLocaleString()}
                                        </span>

                                        <div className="revenue-bar-track">
                                            <div
                                                className="revenue-bar"
                                                style={{
                                                    height: `${(item.revenue /
                                                        Math.max(
                                                            ...revenueChartData.map(
                                                                (data) => data.revenue
                                                            )
                                                        )) * 180
                                                        }px`
                                                }}
                                            />
                                        </div>

                                        <span className="revenue-month">
                                            {item.month}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="admin-overview-section">
                        <h2>Order Overview</h2>
                        <p>Orders by current status</p>

                        <div className="overview-chart">
                            {orderOverview.map((item) => (
                                <div className="overview-item" key={item.status}>
                                    <div className="overview-info">
                                        <span>{item.status}</span>
                                        <strong>{item.count}</strong>
                                    </div>

                                    <div className="overview-track">
                                        <div
                                            className={`overview-bar ${item.status.toLowerCase()}`}
                                            style={{
                                                width: `${orders.length > 0
                                                    ? (item.count / orders.length) * 100
                                                    : 0
                                                    }%`
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
            {activePage === "products" && (
                <div>
                    <ProductManagement />
                </div>
            )}
            {activePage === "orders" && (
                <div>
                    <div className="admin-orders-section">
                        <h2>Customer Orders</h2>

                        <div className="admin-search-box">
                            <input
                                type="text"
                                placeholder="Search by customer name, email, phone or order number..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>

                        <div className="admin-filter-buttons">
                            {["All", "Pending", "Processing", "Shipped", "Delivered"].map(
                                (status) => (
                                    <button
                                        key={status}
                                        className={statusFilter === status ? "active" : ""}
                                        onClick={() => setStatusFilter(status)}
                                    >
                                        {status}
                                    </button>
                                )
                            )}
                        </div>

                        {loading ? (
                            <p>Loading orders...</p>
                        ) : filteredOrders.length === 0 ? (
                            <p>
                                {searchTerm
                                    ? "No matching orders found."
                                    : "No customer orders found."}
                            </p>
                        ) : (
                            <div className="admin-orders-list">
                                {filteredOrders.map((order) => (
                                    <div className="admin-order-card" key={order.id}>
                                        <div className="admin-order-top">
                                            <div>
                                                <span>ORDER NUMBER</span>
                                                <h3>{order.orderNumber || "Order"}</h3>
                                            </div>

                                            <strong>{order.status || "Pending"}</strong>
                                        </div>

                                        <div className="admin-customer-details">
                                            <p><b>Customer:</b> {order.customerName}</p>
                                            <p><b>Email:</b> {order.email}</p>
                                            <p><b>Phone:</b> {order.phone}</p>
                                            <p>
                                                <b>Address:</b>{" "}
                                                {order.shippingAddress?.street},{" "}
                                                {order.shippingAddress?.city},{" "}
                                                {order.shippingAddress?.country}
                                            </p>
                                        </div>

                                        <div className="admin-order-products">
                                            <b>Products</b>

                                            {order.items?.map((item, index) => (
                                                <p key={index}>
                                                    {item.name || item.title} × {item.quantity}
                                                    {" — Rs. "}
                                                    {(item.price * item.quantity).toLocaleString()}
                                                </p>
                                            ))}
                                        </div>

                                        <div className="admin-order-bottom">
                                            <strong>
                                                Total: Rs. {Number(order.total).toLocaleString()}
                                            </strong>

                                            <button
                                                className="view-order-details"
                                                onClick={() => setSelectedOrder(order)}
                                            >
                                                VIEW DETAILS
                                            </button>

                                            <select
                                                value={order.status || "Pending"}
                                                disabled={updatingOrder === order.id}
                                                onChange={(e) =>
                                                    changeOrderStatus(
                                                        { ...order, userId: getUserId(order) },
                                                        e.target.value
                                                    )
                                                }
                                            >
                                                <option value="Pending">Pending</option>
                                                <option value="Processing">Processing</option>
                                                <option value="Shipped">Shipped</option>
                                                <option value="Delivered">Delivered</option>
                                            </select>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
            {selectedOrder && (
                <div
                    className="customer-details-overlay"
                    onClick={() => setSelectedOrder(null)}
                >
                    <div
                        className="customer-details-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            className="close-details"
                            onClick={() => setSelectedOrder(null)}
                        >
                            ×
                        </button>

                        <span>LUMIÈRE SKIN</span>
                        <h2>Customer Order Details</h2>

                        <h3>{selectedOrder.orderNumber || "Order"}</h3>

                        <div className="details-group">
                            <h4>Customer Information</h4>
                            <p><b>Name:</b> {selectedOrder.customerName}</p>
                            <p><b>Email:</b> {selectedOrder.email}</p>
                            <p><b>Phone:</b> {selectedOrder.phone}</p>
                        </div>

                        <div className="details-group">
                            <h4>Shipping Address</h4>
                            <p>
                                {selectedOrder.shippingAddress?.street},{" "}
                                {selectedOrder.shippingAddress?.city},{" "}
                                {selectedOrder.shippingAddress?.postalCode},{" "}
                                {selectedOrder.shippingAddress?.country}
                            </p>
                        </div>

                        <div className="details-group">
                            <h4>Billing Address</h4>
                            <p>
                                {selectedOrder.billingAddress?.street},{" "}
                                {selectedOrder.billingAddress?.city},{" "}
                                {selectedOrder.billingAddress?.postalCode},{" "}
                                {selectedOrder.billingAddress?.country}
                            </p>
                        </div>

                        <div className="details-group">
                            <h4>Payment Information</h4>
                            <p><b>Method:</b> {selectedOrder.paymentMethod}</p>
                            <p><b>Status:</b> {selectedOrder.status}</p>
                        </div>

                        <div className="details-group">
                            <h4>Ordered Products</h4>

                            {selectedOrder.items?.map((item, index) => (
                                <p key={index}>
                                    {item.name || item.title} × {item.quantity}
                                    {" — Rs. "}
                                    {(item.price * item.quantity).toLocaleString()}
                                </p>
                            ))}
                        </div>

                        <h3>
                            Total: Rs. {Number(selectedOrder.total).toLocaleString()}
                        </h3>
                    </div>
                </div>
            )}
        </div>
    );
}

export default AdminPanel;
