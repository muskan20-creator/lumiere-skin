import {
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  serverTimestamp,
  addDoc,
  collection,
  runTransaction
} from "firebase/firestore";

import { db } from "./firebase";
import { logoutUser } from "./auth";
import OrderHistory from "./OrderHistory.jsx";
import AdminPanel from "./AdminPanel.jsx";
import { sendOrderEmail } from "./email";
import Auth from "./Auth.jsx";
import { listenToAuth } from "./auth";
import React, { useEffect, useState, useRef } from "react";


function App() {
  const [cartItems, setCartItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [shopCategory, setShopCategory] = useState("All");
  const [cartOwnerUid, setCartOwnerUid] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const lastSavedCartRef = useRef("");
  const [isOrderSuccess, setIsOrderSuccess] = useState(false);
  const [isLogoutSuccess, setIsLogoutSuccess] = useState(false);
  const [isLogoutConfirm, setIsLogoutConfirm] = useState(false);
  const [skinConcern, setSkinConcern] = useState("");
  const [comparison, setComparison] = useState(50);
  const [currentUser, setCurrentUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [showOrderHistory, setShowOrderHistory] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const isAdmin = currentUser?.email === "adminpanell001@gmail.com";
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerCountry, setCustomerCountry] = useState("Pakistan");
  const [customerCity, setCustomerCity] = useState("");
  const [customerPostalCode, setCustomerPostalCode] = useState("");
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [billingCountry, setBillingCountry] = useState("Pakistan");
  const [billingCity, setBillingCity] = useState("");
  const [billingAddress, setBillingAddress] = useState("");
  const [billingPostalCode, setBillingPostalCode] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "products"),
      (snapshot) => {
        const productsData = snapshot.docs
          .map((productDoc) => ({
            ...productDoc.data(),
            docId: productDoc.id
          }))
          .filter((product) => product.visible === true);

        setProducts(productsData);
      },
      (error) => {
        console.error("Products loading error:", error);
      }
    );

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (currentUser?.email) {
      setCustomerEmail(currentUser.email);
    }
  }, [currentUser]);

  useEffect(() => {
    const unsubscribe = listenToAuth((user) => {
      setCurrentUser(user);
      setAuthChecked(true);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authChecked) return;

    if (!currentUser) {
      setCartItems([]);
      setCartOwnerUid(null);
      return;
    }

    const cartRef = doc(db, "users", currentUser.uid, "cart", "items");

    const unsubscribe = onSnapshot(cartRef, (snapshot) => {
      if (snapshot.exists()) {
        setCartItems(snapshot.data().items || []);
      } else {
        setCartItems([]);
      }

      setCartOwnerUid(currentUser.uid);
    });

    return () => unsubscribe();
  }, [currentUser, authChecked]);
  useEffect(() => {
    if (!currentUser || cartOwnerUid !== currentUser.uid) return;

    const cartData = JSON.stringify(cartItems);

    if (cartData === lastSavedCartRef.current) return;

    const saveCart = async () => {
      try {
        lastSavedCartRef.current = cartData;

        const cartRef = doc(
          db,
          "users",
          currentUser.uid,
          "cart",
          "items"
        );

        await setDoc(cartRef, {
          items: cartItems,
          updatedAt: serverTimestamp()
        });

      } catch (error) {
        console.error("Cart save failed:", error);
      }
    };

    saveCart();
  }, [cartItems, cartOwnerUid, currentUser]);

  const addToCart = (product) => {
    setCartItems((prevItems) => {
      const existing = prevItems.find((item) => item.id === product.id);

      if (existing) {
        return prevItems.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...prevItems, { ...product, quantity: 1 }];
    });
  };
  const updateQuantity = (id, change) => {
    setCartItems((items) =>
      items
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id) => {
    setCartItems((items) => items.filter((item) => item.id !== id));
  };



  const placeOrder = async (e) => {
    e.preventDefault();

    if (!currentUser) {
      alert("Please login before placing your order.");
      return;
    }

    if (cartItems.length === 0) {
      alert("Your cart is empty.");
      return;
    }

    const orderTotal = cartItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );

    let orderNumber = "";

    try {
      const counterRef = doc(
        db,
        "users",
        currentUser.uid,
        "settings",
        "orderCounter"
      );

      const orderRef = doc(
        collection(db, "users", currentUser.uid, "orders")
      );

      await runTransaction(db, async (transaction) => {
        const counterSnap = await transaction.get(counterRef);

        const lastNumber = counterSnap.exists()
          ? counterSnap.data().lastNumber
          : 0;

        const nextNumber = lastNumber + 1;

        orderNumber = `LS-${String(nextNumber).padStart(4, "0")}`;

        transaction.set(counterRef, {
          lastNumber: nextNumber
        });

        transaction.set(orderRef, {
          orderNumber: orderNumber,
          customerName: customerName,
          email: customerEmail,
          phone: customerPhone,

          shippingAddress: {
            country: customerCountry,
            city: customerCity,
            street: customerAddress,
            postalCode: customerPostalCode
          },

          billingAddress: sameAsShipping
            ? {
              country: customerCountry,
              city: customerCity,
              street: customerAddress,
              postalCode: customerPostalCode
            }
            : {
              country: billingCountry,
              city: billingCity,
              street: billingAddress,
              postalCode: billingPostalCode
            },

          sameAsShipping: sameAsShipping,
          paymentMethod: paymentMethod,
          address: customerAddress,
          items: cartItems,
          total: orderTotal,
          status: "Pending",
          createdAt: serverTimestamp()
        });
      });

      // Send confirmation email after order is saved
      try {
        console.log("EMAIL FUNCTION STARTED");
        console.log("Customer email:", customerEmail);
        console.log("Order number:", orderNumber);

        const emailResponse = await sendOrderEmail({
          email: customerEmail,
          customerName: customerName,
          orderNumber: orderNumber,
          items: cartItems,
          total: orderTotal,
          paymentMethod: paymentMethod,
          shippingAddress: {
            country: customerCountry,
            city: customerCity,
            street: customerAddress,
            postalCode: customerPostalCode
          }
        });

        console.log("EMAILJS SUCCESS:", emailResponse);

      } catch (emailError) {
        console.error("EMAILJS ERROR:", emailError);

        alert(
          "Order saved, but email failed: " +
          (emailError.text || emailError.message || "Unknown error")
        );
      }


      setCartItems([]);
      setCustomerName("");
      setCustomerPhone("");
      setCustomerAddress("");
      setCustomerCity("");
      setCustomerPostalCode("");
      setSameAsShipping(true);
      setBillingCity("");
      setBillingAddress("");
      setBillingPostalCode("");

      setIsCheckoutOpen(false);
      setIsOrderSuccess(true);

    } catch (error) {
      console.error("Order save failed:", error);
      alert("Order could not be saved. Please try again.");
    }
  };


  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  useEffect(() => {
    const sections = document.querySelectorAll(
      ".intro, .products, .skin-finder, .why-us, .philosophy, .reviews, .newsletter"
    );

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.15,
      }
    );

    sections.forEach((section) => {
      section.classList.add("reveal-section");
      observer.observe(section);
    });

    return () => observer.disconnect();
  }, []);

  const filteredShopProducts =
    shopCategory === "All"
      ? products
      : products.filter(
        (product) => product.category === shopCategory
      );

  return (
    <div className="website">
      {showAuth && (
        <Auth onClose={() => setShowAuth(false)} />
      )}
      {isCartOpen && (
        <div className="cart-overlay" onClick={() => setIsCartOpen(false)}>
          <div className="cart-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="cart-header">
              <h2>Your Shopping Bag</h2>
              <button onClick={() => setIsCartOpen(false)}>×</button>
            </div>

            {cartItems.length === 0 ? (
              <p className="empty-cart">Your bag is empty.</p>
            ) : (
              <>
                {cartItems.map((item) => (
                  <div className="cart-item" key={item.id}>
                    <div>
                      <h3>{item.name}</h3>
                      <p>Rs. {item.price.toLocaleString()}</p>

                      <div className="quantity-controls">
                        <button onClick={() => updateQuantity(item.id, -1)}>−</button>

                        <span>{item.quantity}</span>

                        <button onClick={() => updateQuantity(item.id, 1)}>+</button>
                      </div>

                      <button
                        className="remove-item"
                        onClick={() => removeFromCart(item.id)}
                      >
                        Remove
                      </button>
                    </div>

                    <strong>
                      Rs. {(item.price * item.quantity).toLocaleString()}
                    </strong>
                  </div>
                ))}

                <div className="cart-total">
                  <h3>Total</h3>
                  <strong>
                    Rs. {cartItems.reduce(
                      (total, item) => total + item.price * item.quantity,
                      0
                    ).toLocaleString()}
                  </strong>
                </div>
                <button
                  className="checkout-btn"
                  onClick={() => {
                    setIsCartOpen(false);
                    setIsCheckoutOpen(true);
                  }}
                >
                  PROCEED TO CHECKOUT
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {isCheckoutOpen && (
        <div className="cart-overlay" onClick={() => setIsCheckoutOpen(false)}>
          <div className="cart-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="cart-header">
              <h2>Checkout</h2>
              <button onClick={() => setIsCheckoutOpen(false)}>×</button>
            </div>

            <form className="checkout-form" onSubmit={placeOrder}>
              <h3>Contact Information</h3>

              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter your email address"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                required
              />
              <label>Full Name</label>
              <input
                type="text"
                placeholder="Enter your full name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
              />

              <label>Phone Number</label>
              <input
                type="tel"
                placeholder="03XX XXXXXXX"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                required
              />

              <h3>Shipping Address</h3>

              <label>Country</label>
              <input
                type="text"
                value={customerCountry}
                onChange={(e) => setCustomerCountry(e.target.value)}
                required
              />

              <label>City</label>
              <input
                type="text"
                placeholder="Enter your city"
                value={customerCity}
                onChange={(e) => setCustomerCity(e.target.value)}
                required
              />

              <label>Street Address</label>
              <textarea
                placeholder="House number, street name, area"
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                required
              />

              <label>Postal Code</label>
              <input
                type="text"
                placeholder="Enter postal code"
                value={customerPostalCode}
                onChange={(e) => setCustomerPostalCode(e.target.value)}
                required
              />

              <h3>Billing Address</h3>

              <label className="billing-checkbox">
                <input
                  type="checkbox"
                  checked={sameAsShipping}
                  onChange={(e) => setSameAsShipping(e.target.checked)}
                />
                Billing address same as shipping address
              </label>

              {!sameAsShipping && (
                <>
                  <label>Country</label>
                  <input
                    type="text"
                    value={billingCountry}
                    onChange={(e) => setBillingCountry(e.target.value)}
                    required
                  />

                  <label>City</label>
                  <input
                    type="text"
                    placeholder="Enter billing city"
                    value={billingCity}
                    onChange={(e) => setBillingCity(e.target.value)}
                    required
                  />

                  <label>Street Address</label>
                  <textarea
                    placeholder="Enter billing street address"
                    value={billingAddress}
                    onChange={(e) => setBillingAddress(e.target.value)}
                    required
                  />

                  <label>Postal Code</label>
                  <input
                    type="text"
                    placeholder="Enter billing postal code"
                    value={billingPostalCode}
                    onChange={(e) => setBillingPostalCode(e.target.value)}
                    required
                  />
                </>
              )}

              <h3>Payment Method</h3>

              <div className="payment-method">
                <label>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="Cash on Delivery"
                    checked={paymentMethod === "Cash on Delivery"}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />

                  <span>Cash on Delivery (COD)</span>
                </label>

                <p>Pay with cash when your order is delivered to your doorstep.</p>
              </div>

              <h3>Order Total</h3>
              <strong>
                Rs. {cartItems.reduce(
                  (total, item) => total + item.price * item.quantity,
                  0
                ).toLocaleString()}
              </strong>

              <button type="submit" className="checkout-btn">
                PLACE ORDER
              </button>
            </form>
          </div>
        </div>
      )}

      {isLogoutConfirm && (
        <div className="success-overlay">
          <div className="success-box">
            <h2>Are You Sure?</h2>
            <p>Do you really want to logout from your account?</p>

            <div className="logout-actions">
              <button onClick={() => setIsLogoutConfirm(false)}>
                CANCEL
              </button>

              <button
                onClick={async () => {
                  try {
                    await logoutUser();
                    setIsLogoutConfirm(false);
                    setIsLogoutSuccess(true);

                    setTimeout(() => {
                      setIsLogoutSuccess(false);
                    }, 2000);
                  } catch (error) {
                    console.error("Logout failed:", error);
                  }
                }}
              >
                YES, LOGOUT
              </button>
            </div>
          </div>
        </div>
      )}

      {isLogoutSuccess && (
        <div className="success-overlay">
          <div className="success-card">
            <div className="success-icon">✓</div>
            <p className="success-small">LUMIÈRE SKIN</p>
            <h2>Logged Out!</h2>
            <p>You have been successfully logged out. We hope to see you again!</p>
          </div>
        </div>
      )}

      {isOrderSuccess && (
        <div className="success-overlay">
          <div className="success-card">
            <div className="success-icon">✓</div>

            <p className="success-small">LUMIÈRE SKIN</p>

            <h2>Order Placed!</h2>

            <p>
              Thank you for choosing Lumière Skin.
              Your beauty journey starts here.
            </p>

            <button
              onClick={() => setIsOrderSuccess(false)}
            >
              CONTINUE SHOPPING
            </button>
          </div>
        </div>
      )}


      <div className="announcement">
        A LITTLE LUXURY FOR YOUR SKIN
      </div>


      <nav className="navbar">
        <a href="#home" className="nav-logo">
          LUMIÈRE <span>SKIN</span>
        </a>

        <button
          className="mobile-menu-toggle"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label="Toggle navigation menu"
          aria-expanded={isMobileMenuOpen}
        >
          {isMobileMenuOpen ? "✕" : "☰"}
        </button>

        <div className={`navbar-content ${isMobileMenuOpen ? "menu-open" : ""}`}>
          <div className="nav-links">
            <a href="#home" onClick={() => setIsMobileMenuOpen(false)}>Home</a>
            <a href="#shop" onClick={() => setIsMobileMenuOpen(false)}>Shop</a>
            <a href="#about" onClick={() => setIsMobileMenuOpen(false)}>Our Story</a>
            <a href="#contact" onClick={() => setIsMobileMenuOpen(false)}>Contact</a>
          </div>

          {currentUser ? (
            <>
              <button className="bag" onClick={() => {
                setShowOrderHistory(true);
                setIsMobileMenuOpen(false);
              }}>MY ORDERS</button>

              {isAdmin && (
                <button className="bag" onClick={() => {
                  setShowAdminPanel(true);
                  setIsMobileMenuOpen(false);
                }}>ADMIN PANEL</button>
              )}

              <button className="bag" onClick={() => {
                setIsLogoutConfirm(true);
                setIsMobileMenuOpen(false);
              }}>LOG OUT</button>
            </>
          ) : (
            <button className="bag" onClick={() => {
              setShowAuth(true);
              setIsMobileMenuOpen(false);
            }}>LOGIN / SIGN UP</button>
          )}

          <button className="bag" onClick={() => {
            setIsCartOpen(true);
            setIsMobileMenuOpen(false);
          }}>
            My Bag ({cartCount})
          </button>
        </div>
      </nav>


      {showOrderHistory && currentUser && (
        <div className="order-history-overlay">
          <div className="order-history-modal">

            <button
              className="close-order-history"
              onClick={() => setShowOrderHistory(false)}
            >
              ×
            </button>

            <OrderHistory currentUser={currentUser} />

          </div>
        </div>
      )}


      {showAdminPanel && isAdmin && (
        <div className="admin-panel-overlay">
          <button
            className="close-admin-panel"
            onClick={() => setShowAdminPanel(false)}
          >
            ×
          </button>

          <AdminPanel />
        </div>
      )}


      {/* HERO SECTION */}
      <section className="hero" id="home">
        <div className="hero-content">
          <p className="eyebrow">THE ART OF SKINCARE</p>
          <h2>Glow begins<br />with <i>you.</i></h2>
          <p>
            Thoughtfully crafted skincare for naturally
            radiant, healthy-looking skin.
          </p>
          <a href="#shop" className="shop-button">
            EXPLORE COLLECTION
          </a>
        </div>

        <div className="hero-image">
          <div className="image-text">The Beauty of Radiance</div>
        </div>
      </section>

      {/* INTRO SECTION */}
      <section className="intro" id="about">
        <p>SKINCARE, SIMPLIFIED</p>
        <h2>Beauty that feels as good<br />as it looks.</h2>
        <span>
          Discover a little everyday luxury with skincare
          made to celebrate your natural glow.
        </span>
      </section>

      {/* PRODUCTS SECTION */}
      <section className="products" id="shop">
        <p className="eyebrow">THE COLLECTION</p>
        <h2>Discover your glow</h2>
        <div className="shop-category-filter">

          <button
            className={shopCategory === "All" ? "active" : ""}
            onClick={() => setShopCategory("All")}
          >
            ALL PRODUCTS
          </button>

          <button onClick={() => setShopCategory("Serums")}>
            SERUMS
          </button>

          <button onClick={() => setShopCategory("Moisturizers")}>
            MOISTURIZERS
          </button>

          <button onClick={() => setShopCategory("Cleansers")}>
            CLEANSERS
          </button>

          <button onClick={() => setShopCategory("Sunscreens")}>
            SUNSCREENS
          </button>

          <button onClick={() => setShopCategory("Face Masks")}>
            FACE MASKS
          </button>

        </div>
        <div className="product-grid">
          <p className="shop-product-count">
            Showing {filteredShopProducts.length} products
          </p>
          {filteredShopProducts.length === 0 && (
            <div className="no-products-message">
              <h3>No Products Found</h3>
              <p>We're preparing something beautiful for you.</p>
            </div>
          )}
          {filteredShopProducts.map((product, index) => (
            <div className="product" key={product.docId}>
              <div className={`product-image product-${["one", "two", "three"][index % 3]}`}>
                <img
                  src={product.image}
                  alt={`Lumière ${product.name}`}
                />
              </div>

              <h3>{product.name}</h3>

              <p>Rs. {Number(product.price).toLocaleString()}</p>

              <button
                className="add-to-bag"
                onClick={() =>
                  addToCart({
                    id: product.id,
                    name: product.name,
                    price: Number(product.price)
                  })
                }
              >
                ADD TO BAG
              </button>
            </div>
          ))}
        </div>

      </section>

      {/* SKIN CONCERN FINDER */}
      <section className="skin-finder">
        <p className="eyebrow">YOUR PERSONAL SKINCARE GUIDE</p>

        <h2>What does your skin need?</h2>

        <p className="finder-description">
          Discover the perfect skincare essential for your skin.
        </p>

        <div className="skin-options">
          <button
            className={skinConcern === "dullness" ? "active" : ""}
            onClick={() => setSkinConcern("dullness")}
          >
            Dull & Tired Skin
          </button>

          <button
            className={skinConcern === "dryness" ? "active" : ""}
            onClick={() => setSkinConcern("dryness")}
          >
            Dry & Dehydrated Skin
          </button>

          <button
            className={skinConcern === "oily" ? "active" : ""}
            onClick={() => setSkinConcern("oily")}
          >
            Oily Skin
          </button>
        </div>

        {skinConcern && (
          <div className="skin-result">
            <p>Your skincare match</p>

            <h3>
              {skinConcern === "dullness" && "Radiance Serum"}
              {skinConcern === "dryness" && "Velvet Moisturizer"}
              {skinConcern === "oily" && "Gentle Cleanser"}
            </h3>

            <span>
              {skinConcern === "dullness" &&
                "A brightening-inspired choice for a fresh-looking glow."}
              {skinConcern === "dryness" &&
                "A nourishing choice for soft and moisturized-feeling skin."}
              {skinConcern === "oily" &&
                "A gentle cleansing choice for your skincare routine."}
            </span>
          </div>
        )}
      </section>

      {/* BEFORE & AFTER SECTION */}
      <section className="comparison-section">
        <p className="eyebrow">THE GLOW EXPERIENCE</p>

        <h2>A closer look at radiance.</h2>

        <p className="comparison-description">
          Explore the beauty of a skincare-inspired transformation.
        </p>

        <div className="comparison-container">
          <img
            src="/images/after.jpg"
            alt="After"
            className="comparison-after"
          />

          <div
            className="comparison-before"
            style={{ width: `${comparison}%` }}
          >
            <img
              src="/images/before.jpg"
              alt="Before"
            />
          </div>

          <div
            className="comparison-line"
            style={{ left: `${comparison}%` }}
          >
            <span>↔</span>
          </div>
        </div>

        <div className="comparison-labels">
          <span>BEFORE</span>
          <span>AFTER</span>
        </div>

        <input
          className="comparison-range"
          type="range"
          min="0"
          max="100"
          value={comparison}
          onChange={(e) => setComparison(Number(e.target.value))}
          aria-label="Compare before and after images"
        />
      </section>
      {/* PREMIUM INGREDIENTS SECTION */}
      <section className="ingredients-section">
        <p className="eyebrow">THE ART OF SKINCARE</p>

        <h2>Ingredients your skin will love.</h2>

        <p className="ingredients-description">
          Thoughtfully selected essentials for a naturally radiant-looking complexion.
        </p>

        <div className="ingredients-grid">

          <div className="ingredient-card">
            <div className="ingredient-number">01</div>
            <h3>Hyaluronic Acid</h3>
            <p>
              A hydration-loving ingredient that helps skin feel soft,
              smooth and refreshed.
            </p>
            <span>DEEP HYDRATION</span>
          </div>

          <div className="ingredient-card">
            <div className="ingredient-number">02</div>
            <h3>Vitamin C</h3>
            <p>
              A skincare favourite that helps improve the appearance
              of dull and tired-looking skin.
            </p>
            <span>RADIANT GLOW</span>
          </div>

          <div className="ingredient-card">
            <div className="ingredient-number">03</div>
            <h3>Niacinamide</h3>
            <p>
              Helps support a balanced-looking complexion and
              smoother-looking skin.
            </p>
            <span>SKIN BALANCE</span>
          </div>

        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="why-us">
        <p className="eyebrow">THE LUMIÈRE PROMISE</p>
        <h2>Little things that make<br />a beautiful difference.</h2>

        <div className="features-grid">
          <div className="feature">
            <span>01</span>
            <h3>Thoughtful Formulas</h3>
            <p>Skincare made with care and attention to every detail.</p>
          </div>

          <div className="feature">
            <span>02</span>
            <h3>Everyday Luxury</h3>
            <p>A beautiful skincare experience, made part of your daily ritual.</p>
          </div>

          <div className="feature">
            <span>03</span>
            <h3>Your Natural Glow</h3>
            <p>Celebrate your skin and let your natural beauty shine.</p>
          </div>
        </div>
      </section>

      {/* BRAND STORY */}
      <section className="philosophy">
        <div className="philosophy-content">
          <p className="eyebrow">A NOTE FROM LUMIÈRE</p>
          <h2>Skincare is more<br />than a routine.</h2>
          <p>
            It's a moment to slow down, care for yourself,
            and feel beautiful in your own skin. At Lumière,
            we believe that beauty begins with the little
            moments of self-love.
          </p>
          <a href="#shop" className="shop-button">DISCOVER OUR WORLD</a>
        </div>
      </section>

      {/* CUSTOMER REVIEWS */}
      <section className="reviews">
        <p className="eyebrow">KIND WORDS</p>
        <h2>A little love from our community.</h2>

        <div className="reviews-grid">
          <div className="review">
            <div className="stars">★★★★★</div>
            <p>"A beautiful addition to my everyday skincare routine."</p>
            <span>— A Happy Customer</span>
          </div>

          <div className="review">
            <div className="stars">★★★★★</div>
            <p>"Love the simple, elegant feel of the whole experience."</p>
            <span>— A Happy Customer</span>
          </div>

          <div className="review">
            <div className="stars">★★★★★</div>
            <p>"A little self-care moment that I look forward to."</p>
            <span>— A Happy Customer</span>
          </div>
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="newsletter">
        <p className="eyebrow">STAY IN THE GLOW</p>
        <h2>A little beauty in your inbox.</h2>
        <p>Discover skincare inspiration, beauty notes and more.</p>

        <form className="newsletter-form" onSubmit={(e) => e.preventDefault()}>
          <input
            type="email"
            placeholder="Enter your email address"
            required
          />
          <button type="submit">SUBSCRIBE</button>
        </form>
      </section>

      {/* FOOTER */}
      <footer id="contact">
        <h2>LUMIÈRE SKIN</h2>
        <p>A little love for your skin, every day.</p>

        <div className="footer-links">
          <a href="#home">Home</a>
          <a href="#shop">Shop</a>
          <a href="#about">Our Story</a>
          <a href="#contact">Contact</a>
        </div>

        <p>© 2026 LUMIÈRE SKIN. All rights reserved.</p>
      </footer>

    </div>
  );
}

export default App;
