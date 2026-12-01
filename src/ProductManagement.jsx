
import React, { useEffect, useState } from "react";

import {
    collection,
    onSnapshot,
    addDoc,
    updateDoc,
    deleteDoc,
    doc
} from "firebase/firestore";

import { db } from "./firebase";

function ProductManagement() {
    const [products, setProducts] = useState([]);

    const [categoryFilter, setCategoryFilter] = useState("All");
    const [searchTerm, setSearchTerm] = useState("");
    const [name, setName] = useState("");
    const [price, setPrice] = useState("");
    const [image, setImage] = useState("");
    const [category, setCategory] = useState("Serums");

    const [editingProduct, setEditingProduct] = useState(null);
    const [deleteProduct, setDeleteProduct] = useState(null);
    const [notice, setNotice] = useState(null);

    useEffect(() => {
        const unsubscribe = onSnapshot(
            collection(db, "products"),
            (snapshot) => {
                const productList = snapshot.docs.map((item) => ({
                    ...item.data(),
                    docId: item.id
                }));

                setProducts(productList);
            },
            (error) => {
                console.error("Products loading error:", error);
            }
        );

        return () => unsubscribe();
    }, []);

    // ADD PRODUCT
    const handleAddProduct = async (e) => {
        e.preventDefault();

        try {
            await addDoc(collection(db, "products"), {
                id: Date.now(),
                name,
                price: Number(price),
                image,
                category,
                visible: true
            });

            setName("");
            setPrice("");
            setImage("");
            setCategory("Serums");

            setNotice({
                type: "success",
                title: "Product Added!",
                message: "Your new product has been added successfully."
            });

        } catch (error) {
            console.error(error);

            setNotice({
                type: "error",
                title: "Something Went Wrong",
                message: "Could not add the product. Please try again."
            });
        }
    };

    // OPEN EDIT POPUP
    const handleEditProduct = (product) => {
        setEditingProduct({
            ...product,
            editName: product.name,
            editPrice: product.price,
            editImage: product.image,
            editCategory: product.category || "Serums"
        });
    };

    // UPDATE PRODUCT
    const handleUpdateProduct = async (e) => {
        e.preventDefault();

        try {
            await updateDoc(
                doc(db, "products", editingProduct.docId),
                {
                    name: editingProduct.editName,
                    price: Number(editingProduct.editPrice),
                    image: editingProduct.editImage,
                    category: editingProduct.editCategory
                }
            );

            setEditingProduct(null);

            setNotice({
                type: "success",
                title: "Product Updated!",
                message: "Your product details have been updated successfully."
            });

        } catch (error) {
            console.error(error);

            setNotice({
                type: "error",
                title: "Update Failed",
                message: "Could not update the product. Please try again."
            });
        }
    };

    // DELETE PRODUCT
    const handleDeleteProduct = async () => {
        try {
            await deleteDoc(
                doc(db, "products", deleteProduct.docId)
            );

            setDeleteProduct(null);

            setNotice({
                type: "success",
                title: "Product Deleted!",
                message: "The product has been removed successfully."
            });

        } catch (error) {
            console.error(error);

            setDeleteProduct(null);

            setNotice({
                type: "error",
                title: "Delete Failed",
                message: "Could not delete the product. Please try again."
            });
        }
    };

    // HIDE / SHOW PRODUCT
    const handleToggleVisibility = async (product) => {
        try {
            await updateDoc(
                doc(db, "products", product.docId),
                {
                    visible: !product.visible
                }
            );

            setNotice({
                type: "success",
                title: product.visible ? "Product Hidden!" : "Product Visible!",
                message: product.visible
                    ? "This product is now hidden from your shop."
                    : "This product is now visible in your shop."
            });

        } catch (error) {
            console.error(error);

            setNotice({
                type: "error",
                title: "Action Failed",
                message: "Could not change product visibility."
            });
        }
    };

    const filteredProducts = products.filter((product) => {
        const matchesCategory =
            categoryFilter === "All" ||
            product.category === categoryFilter;

        const matchesSearch =
            product.name.toLowerCase().includes(searchTerm.toLowerCase());

        return matchesCategory && matchesSearch;
    });

    return (
        <div className="product-management">

            <h2>Product Management</h2>

            {/* ADD PRODUCT FORM */}
            <form
                onSubmit={handleAddProduct}
                className="product-form"
            >

                <input
                    type="text"
                    placeholder="Product Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                />

                <input
                    type="number"
                    placeholder="Product Price"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    required
                    min="1"
                />

                <input
                    type="text"
                    placeholder="Product Image Path"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    required
                />

                <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                >
                    <option value="Serums">Serums</option>
                    <option value="Moisturizers">Moisturizers</option>
                    <option value="Cleansers">Cleansers</option>
                    <option value="Sunscreens">Sunscreens</option>
                    <option value="Face Masks">Face Masks</option>
                </select>

                <button type="submit">
                    ADD PRODUCT
                </button>

            </form>

            {/* ALL PRODUCTS */}
            <div className="managed-products">

                <h3>All Products</h3>

                <div className="product-filters">

                    <input
                        type="text"
                        placeholder="Search product..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />

                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                    >
                        <option value="All">All Categories</option>
                        <option value="Serums">Serums</option>
                        <option value="Moisturizers">Moisturizers</option>
                        <option value="Cleansers">Cleansers</option>
                        <option value="Sunscreens">Sunscreens</option>
                        <option value="Face Masks">Face Masks</option>
                    </select>

                </div>

                {filteredProducts.map((product) => (
                    <div className="managed-product" key={product.docId}>

                        <img src={product.image} alt={product.name} />

                        <div className="managed-product-info">
                            <h4>{product.name}</h4>

                            <p>Rs. {Number(product.price).toLocaleString()}</p>

                            <p>Category: {product.category || "Uncategorized"}</p>

                            <p>{product.visible ? "Visible" : "Hidden"}</p>

                            <div className="managed-product-actions">

                                <button type="button" onClick={() => handleEditProduct(product)}>
                                    EDIT
                                </button>

                                <button type="button" onClick={() => setDeleteProduct(product)}>
                                    DELETE
                                </button>

                                <button type="button" onClick={() => handleToggleVisibility(product)}>
                                    {product.visible ? "HIDE PRODUCT" : "SHOW PRODUCT"}
                                </button>

                            </div>
                        </div>

                    </div>
                ))}

                {/* EDIT PRODUCT POPUP */}
                {editingProduct && (

                    <div
                        className="product-modal-overlay"
                        onClick={() => setEditingProduct(null)}
                    >

                        <div
                            className="product-modal"
                            onClick={(e) => e.stopPropagation()}
                        >

                            <button
                                type="button"
                                className="product-modal-close"
                                onClick={() => setEditingProduct(null)}
                            >
                                ×
                            </button>

                            <span className="product-modal-brand">
                                LUMIÈRE SKIN
                            </span>

                            <h2>Edit Product</h2>

                            <p className="product-modal-subtitle">
                                Update your product details below.
                            </p>

                            <form
                                className="product-modal-form"
                                onSubmit={handleUpdateProduct}
                            >

                                <label>Product Name</label>

                                <input
                                    type="text"
                                    value={editingProduct.editName}
                                    onChange={(e) =>
                                        setEditingProduct({
                                            ...editingProduct,
                                            editName: e.target.value
                                        })
                                    }
                                    required
                                />

                                <label>Product Price</label>

                                <input
                                    type="number"
                                    min="1"
                                    value={editingProduct.editPrice}
                                    onChange={(e) =>
                                        setEditingProduct({
                                            ...editingProduct,
                                            editPrice: e.target.value
                                        })
                                    }
                                    required
                                />

                                <label>Product Image Path</label>

                                <input
                                    type="text"
                                    value={editingProduct.editImage}
                                    onChange={(e) =>
                                        setEditingProduct({
                                            ...editingProduct,
                                            editImage: e.target.value
                                        })
                                    }
                                    required
                                />

                                <label>Product Category</label>

                                <select
                                    value={editingProduct.editCategory}
                                    onChange={(e) =>
                                        setEditingProduct({
                                            ...editingProduct,
                                            editCategory: e.target.value
                                        })
                                    }
                                >
                                    <option value="Serums">Serums</option>
                                    <option value="Moisturizers">Moisturizers</option>
                                    <option value="Cleansers">Cleansers</option>
                                    <option value="Sunscreens">Sunscreens</option>
                                    <option value="Face Masks">Face Masks</option>
                                </select>

                                <button
                                    type="submit"
                                    className="product-modal-submit"
                                >
                                    SAVE CHANGES
                                </button>

                                <button
                                    type="button"
                                    className="product-modal-cancel"
                                    onClick={() => setEditingProduct(null)}
                                >
                                    CANCEL
                                </button>

                            </form>

                        </div>

                    </div>

                )}

                {/* DELETE CONFIRMATION POPUP */}
                {deleteProduct && (

                    <div
                        className="product-modal-overlay"
                        onClick={() => setDeleteProduct(null)}
                    >

                        <div
                            className="product-confirm-modal"
                            onClick={(e) => e.stopPropagation()}
                        >

                            <span className="product-modal-brand">
                                LUMIÈRE SKIN
                            </span>

                            <h2>Delete Product?</h2>

                            <p>
                                Are you sure you want to delete
                                {" "}{deleteProduct.name}?
                            </p>

                            <button
                                type="button"
                                className="product-delete-confirm"
                                onClick={handleDeleteProduct}
                            >
                                YES, DELETE
                            </button>

                            <button
                                type="button"
                                className="product-modal-cancel"
                                onClick={() => setDeleteProduct(null)}
                            >
                                CANCEL
                            </button>

                        </div>

                    </div>

                )}

                {/* SUCCESS / ERROR POPUP */}
                {notice && (

                    <div
                        className="product-modal-overlay"
                        onClick={() => setNotice(null)}
                    >

                        <div
                            className="product-notice-modal"
                            onClick={(e) => e.stopPropagation()}
                        >

                            <div className="product-notice-icon">
                                {notice.type === "success" ? "✓" : "!"}
                            </div>

                            <span className="product-modal-brand">
                                LUMIÈRE SKIN
                            </span>

                            <h2>{notice.title}</h2>

                            <p>{notice.message}</p>

                            <button
                                type="button"
                                className="product-modal-submit"
                                onClick={() => setNotice(null)}
                            >
                                CONTINUE
                            </button>

                        </div>

                    </div>

                )}

            </div>
        </div>
    );
}

export default ProductManagement;
