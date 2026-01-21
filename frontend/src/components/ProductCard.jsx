import React, { useState } from 'react';
import CountdownTimer from './CountdownTimer';
import { formatPrice } from '../utils/helpers';
import api from '../utils/api';

const ProductCard = ({ product, onPurchaseSuccess }) => {
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const isFlashSale = product.is_flash_sale_active;
  const originalPrice = parseFloat(product.price);
  const discountedPrice = isFlashSale
    ? originalPrice * (1 - product.discount_percentage / 100)
    : originalPrice;
  const savings = originalPrice - discountedPrice;

  const handlePurchase = async () => {
    if (quantity < 1 || quantity > product.inventory) {
      setMessage({ type: 'error', text: 'Invalid quantity' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const response = await api.post('/orders', {
        product_id: product.id,
        quantity: quantity,
        customer_email: `customer${Date.now()}@example.com`, // Demo email
      });

      setMessage({ 
        type: 'success', 
        text: `Order placed successfully! Total: ${formatPrice(response.data.order.total_amount)}` 
      });
      
      if (onPurchaseSuccess) {
        onPurchaseSuccess();
      }
      
      setQuantity(1);
    } catch (error) {
      const errorMsg = error.response?.data?.error || 'Failed to place order';
      setMessage({ type: 'error', text: errorMsg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card p-4 relative overflow-hidden group">
      {isFlashSale && (
        <div className="flash-badge">
          🔥 {product.discount_percentage}% OFF
        </div>
      )}

      {/* Product Image */}
      <div className="relative overflow-hidden rounded-lg mb-4 aspect-video bg-slate-700">
        <img
          src={product.image_url}
          alt={product.name}
          className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500"
          onError={(e) => {
            e.target.src = 'https://via.placeholder.com/500x300?text=Product+Image';
          }}
        />
        {product.inventory < 10 && (
          <div className="absolute bottom-2 left-2 bg-red-600 text-white text-xs px-2 py-1 rounded">
            Only {product.inventory} left!
          </div>
        )}
      </div>

      {/* Product Info */}
      <h3 className="text-lg font-bold text-white mb-2 line-clamp-2">
        {product.name}
      </h3>
      <p className="text-slate-400 text-sm mb-3 line-clamp-2">
        {product.description}
      </p>

      {/* Price */}
      <div className="mb-3">
        {isFlashSale ? (
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-green-400">
                {formatPrice(discountedPrice)}
              </span>
              <span className="text-sm text-slate-500 line-through">
                {formatPrice(originalPrice)}
              </span>
            </div>
            <div className="text-xs text-green-400">
              Save {formatPrice(savings)}!
            </div>
          </div>
        ) : (
          <span className="text-2xl font-bold text-white">
            {formatPrice(originalPrice)}
          </span>
        )}
      </div>

      {/* Countdown Timer */}
      {isFlashSale && (
        <div className="mb-4 p-2 bg-slate-900/50 rounded-lg">
          <CountdownTimer 
            endTime={product.end_time} 
            onExpire={() => window.location.reload()}
          />
        </div>
      )}

      {/* Quantity Selector */}
      <div className="flex items-center gap-2 mb-4">
        <label className="text-sm text-slate-400">Qty:</label>
        <input
          type="number"
          min="1"
          max={product.inventory}
          value={quantity}
          onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
          className="bg-slate-700 text-white px-3 py-1 rounded w-20 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <span className="text-xs text-slate-500">
          (Max: {product.inventory})
        </span>
      </div>

      {/* Purchase Button */}
      <button
        onClick={handlePurchase}
        disabled={loading || product.inventory === 0}
        className={`w-full ${
          product.inventory === 0
            ? 'bg-slate-600 cursor-not-allowed'
            : isFlashSale
            ? 'btn-danger'
            : 'btn-primary'
        } disabled:opacity-50`}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="animate-spin">⚙️</span>
            Processing...
          </span>
        ) : product.inventory === 0 ? (
          'OUT OF STOCK'
        ) : (
          `🛒 Buy Now ${isFlashSale ? '- Flash Sale!' : ''}`
        )}
      </button>

      {/* Message */}
      {message && (
        <div
          className={`mt-3 p-2 rounded text-sm ${
            message.type === 'success'
              ? 'bg-green-900/50 text-green-300 border border-green-700'
              : 'bg-red-900/50 text-red-300 border border-red-700'
          }`}
        >
          {message.text}
        </div>
      )}
    </div>
  );
};

export default ProductCard;
