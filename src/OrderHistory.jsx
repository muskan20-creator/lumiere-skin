
import React, { useEffect, useState } from "react";
import {
    collection,
    onSnapshot,
    query,
    orderBy
} from "firebase/firestore";

import { db } from "./firebase";

function OrderHistory({ currentUser }) {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedOrder, setSelectedOrder] = useState(null);

    useEffect(() => {
        if (!currentUser) return;

        const ordersRef = collection(
            db,
            "users",
            currentUser.uid,
            "orders"
        );

        const ordersQuery = query(
            ordersRef,
            orderBy("createdAt", "desc")
        );

        const unsubscribe = onSnapshot(
            ordersQuery,
            (snapshot) => {
                const orderList = snapshot.docs.map((doc) => ({
                    id: doc.id,
                    ...doc.data()
                }));

                setOrders(orderList);
                setLoading(false);
            },
            (error) => {
                console.error("Orders loading failed:", error);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, [currentUser]);

    if (loading) {
        return <div className="order-history">Loading orders...</div>;
    }

    return (
        <section className="order-history">
            <div className="order-history-heading">
                <span>WELCOME BACK</span>

                <h2>
                    {currentUser.displayName || currentUser.email}
                </h2>

                <p>Here are your previous orders.</p>

            </div>

            {orders.length === 0 ? (
                <div className="no-orders">
                    <h3>No Orders Yet</h3>
                    <p>Your orders will appear here after your first purchase.</p>
                </div>
            ) : (
                <div className="orders-list">
                    {orders.map((order) => (
                        <div className="order-card" key={order.id}>
                            <div className="order-card-top">
                                <div>
                                    <span>ORDER NUMBER</span>
                                    <h3>{order.orderNumber || "Order"}</h3>
                                </div>

                                <span className="order-status">
                                    {order.status || "Pending"}
                                </span>
                            </div>

                            <div className="order-products">
                                {order.items?.map((item, index) => (
                                    <div className="order-product" key={index}>
                                        <span>
                                            {item.name || item.title} × {item.quantity}
                                        </span>
                                        <span>
                                            Rs. {(item.price * item.quantity).toLocaleString()}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            <div className="order-card-bottom">
                                <span>
                                    {order.createdAt?.toDate
                                        ? order.createdAt.toDate().toLocaleDateString()
                                        : "Date unavailable"}
                                </span>

                                <strong>
                                    Total: Rs. {order.total?.toLocaleString()}
                                </strong>

                                <button
                                    className="track-order-btn"
                                    onClick={() => setSelectedOrder(order)}
                                >
                                    TRACK ORDER
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

            )}
            {selectedOrder && (
                <div
                    className="tracking-overlay"
                    onClick={() => setSelectedOrder(null)}
                >
                    <div
                        className="tracking-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            className="close-tracking"
                            onClick={() => setSelectedOrder(null)}
                        >
                            ×
                        </button>

                        <p className="tracking-label">LUMIÈRE SKIN</p>

                        <h2>Track Your Order</h2>

                        <p className="tracking-number">
                            {selectedOrder.orderNumber}
                        </p>

                        <div className="tracking-steps">
                            {[
                                { status: "Pending", label: "Order Placed" },
                                { status: "Processing", label: "Processing" },
                                { status: "Shipped", label: "Shipped" },
                                { status: "Delivered", label: "Delivered" }
                            ].map((step, index) => {
                                const statuses = [
                                    "Pending",
                                    "Processing",
                                    "Shipped",
                                    "Delivered"
                                ];

                                const currentIndex = statuses.indexOf(
                                    selectedOrder.status || "Pending"
                                );

                                const completed = index <= currentIndex;

                                return (
                                    <div className="tracking-step" key={step.status}>
                                        <div
                                            className={`tracking-circle ${completed ? "completed" : ""
                                                }`}
                                        >
                                            {completed ? "✓" : index + 1}
                                        </div>

                                        <div className="tracking-step-text">
                                            <strong>{step.label}</strong>
                                            <span>
                                                {completed ? "Completed" : "Waiting"}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <p className="tracking-note">
                            Your order progress will update as its status changes.
                        </p>
                    </div>
                </div>
            )}
        </section>
    );
}

export default OrderHistory;
