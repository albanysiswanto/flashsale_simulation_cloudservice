import React, { useState, useEffect } from 'react';
import ProductCard from '../components/ProductCard';
import api from '../utils/api';

const HomePage = () => {
  const [products, setProducts] = useState([]);
  const [flashSales, setFlashSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [productsRes, flashSalesRes] = await Promise.all([
        api.get('/products'),
        api.get('/flash-sales/active'),
      ]);
      
      setProducts(productsRes.data);
      setFlashSales(flashSalesRes.data);
      setError(null);
    } catch (err) {
      setError('Failed to load products. Please try again.');
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    
    // Refresh every 30 seconds to update flash sale status
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const handlePurchaseSuccess = () => {
    // Refresh products to update inventory
    fetchData();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin text-6xl mb-4">⚡</div>
          <p className="text-white text-xl">Loading amazing deals...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">❌</div>
          <p className="text-red-400 text-xl mb-4">{error}</p>
          <button onClick={fetchData} className="btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  const flashSaleProducts = products.filter((p) => p.is_flash_sale_active);
  const regularProducts = products.filter((p) => !p.is_flash_sale_active);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-lg border-b border-slate-700 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                ⚡ Flash Sale Arena
              </h1>
              <p className="text-slate-400 mt-1">
                Catch the lightning deals before they're gone!
              </p>
            </div>
            {flashSales.length > 0 && (
              <div className="hidden md:flex items-center gap-2 bg-gradient-to-r from-orange-600 to-red-600 px-6 py-3 rounded-full">
                <span className="text-white font-bold text-lg">
                  🔥 {flashSales.length} Active Flash Sale{flashSales.length > 1 ? 's' : ''}!
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Flash Sales Section */}
        {flashSaleProducts.length > 0 && (
          <section className="mb-12">
            <div className="flex items-center gap-3 mb-6">
              <h2 className="text-3xl font-bold text-white flex items-center gap-2">
                <span className="animate-pulse">🔥</span>
                Flash Sales - Limited Time!
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {flashSaleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onPurchaseSuccess={handlePurchaseSuccess}
                />
              ))}
            </div>
          </section>
        )}

        {/* Regular Products Section */}
        {regularProducts.length > 0 && (
          <section>
            <h2 className="text-3xl font-bold text-white mb-6">
              All Products
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {regularProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onPurchaseSuccess={handlePurchaseSuccess}
                />
              ))}
            </div>
          </section>
        )}

        {products.length === 0 && (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">📦</div>
            <p className="text-slate-400 text-xl">No products available</p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-700 mt-20">
        <div className="container mx-auto px-4 py-8 text-center text-slate-400">
          <p>
            © 2026 Flash Sale Arena - Cloud-Native E-Commerce Platform
          </p>
          <p className="text-sm mt-2">
            Built with Node.js, React, PostgreSQL, Redis, Prometheus & Grafana
          </p>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
