from rest_framework import serializers
from .models import Product, Category, CurrencyPrice, Order, OrderItem, UserProfile, ProductMedia, StoreConfiguration, Cart, CartItem

# 1. Currency Price Serializer
class CurrencyPriceSerializer(serializers.ModelSerializer):
    # Dynamic computation field determining the price markdown percentage drop
    discount_percentage = serializers.SerializerMethodField()

    class Meta:
        model = CurrencyPrice
        fields = ('currency', 'price', 'original_price', 'discount_percentage')

    def get_discount_percentage(self, obj):
        if obj.original_price and obj.original_price > obj.price:
            discount = ((obj.original_price - obj.price) / obj.original_price) * 100
            return round(discount)
        return 0


# 2. Category Serializer (Updated: Stripped of image data for clean modern text menus)
class CategorySerializer(serializers.ModelSerializer):
    children = serializers.SerializerMethodField()

    class Meta:
        model = Category
        # ❌ Removed "image_url" completely to reflect the clean navbar layout
        fields = ("id", "name", "slug", "children")

    def get_children(self, obj):
        # Allow multi-level deep serialization so grandchildren are exposed
        if obj.children.exists():
            serializer = CategorySerializer(obj.children.all(), many=True)
            return serializer.data
        return []
    

# 3. Product Media Serializer (For Multiple Gallery Images/Videos)
class ProductMediaSerializer(serializers.ModelSerializer):
    url = serializers.CharField(source='get_url', read_only=True)

    class Meta:
        model = ProductMedia
        fields = ('id', 'media_type', 'title', 'url', 'order')


# 4. Product Serializer (Updated with all LAAM dynamic specs & shipping details)
class ProductSerializer(serializers.ModelSerializer):
    prices = CurrencyPriceSerializer(many=True, read_only=True)
    get_image = serializers.ReadOnlyField()
    get_thumbnail = serializers.ReadOnlyField()
    category = CategorySerializer(read_only=True)
    
    # Nested representation of additional images/videos using the related_name='media'
    media = ProductMediaSerializer(many=True, read_only=True)
    
    # Maps properties computed dynamically at the model layer
    in_stock = serializers.BooleanField(source='is_in_stock', read_only=True)
    size_options = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = (
            "id",
            "name",
            "slug",
            "brand_name",
            "description",
            "get_image",
            "get_thumbnail",
            "stock",
            "in_stock",       # Unlocks the "Add to Cart" button on frontend
            "date_added",     # Displays creation timestamp
            "category",       # Resolves "Unassigned" fallback layout issue
            "fabric_type",
            "stitching_type",
            "material_type",
            "prices",
            "size_options",   # Passes clean parsed array list strings
            "media",          # Resolves empty gallery tray issue
            
            # 🆕 Added LAAM Product Page dynamic specification fields
            "color_type",
            "lining_attached",
            "product_id_sku",
            "disclaimer",
            
            # 🆕 Added LAAM dynamic shipping parameters
            "shipping_badge_text",
            "shipping_est_days",
        )

    def get_size_options(self, obj):
        # Calls the model helper method to safely transform comma-split strings to arrays
        return obj.get_size_options()


# 5. Order Item Serializer
class OrderItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    
    class Meta:
        model = OrderItem
        fields = ("id", "product", "size", "stitching_selected", "price", "quantity")


# 6. Order Serializer
class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    
    class Meta:
        model = Order
        fields = (
            "id", "first_name", "last_name", "email", "phone",
            "address", "zipcode", "place", "total_amount",
            "stripe_payment_intent_id", "is_paid", "created_at", "items"
        )


# 7. User Profile Serializer
class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = ("id", "phone", "address", "zipcode", "place")

class StoreConfigurationSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoreConfiguration
        fields = ('brand_name', 'brand_tagline', 'logo')

class CartItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='product.name')
    product_image = serializers.SerializerMethodField()
    unit_price = serializers.SerializerMethodField()
    total_cost = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = [
            'id', 'product', 'product_name', 'product_image',
            'size', 'stitching_selected', 'quantity', 
            'unit_price', 'total_cost'
        ]

    def get_product_image(self, obj):
        return obj.product.get_thumbnail()

    def get_unit_price(self, obj):
        return str(obj.get_unit_price())

    def get_total_cost(self, obj):
        return str(obj.get_cost())


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    total_price = serializers.SerializerMethodField()
    total_quantity = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ['id', 'currency', 'items', 'total_price', 'total_quantity']

    def get_total_price(self, obj):
        return str(obj.get_total_price())

    def get_total_quantity(self, obj):
        return obj.get_total_quantity()
    

class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    total_price = serializers.SerializerMethodField()
    total_quantity = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ['id', 'currency', 'items', 'total_price', 'total_quantity']

    def get_total_price(self, obj):
        return str(obj.get_total_price())

    def get_total_quantity(self, obj):
        return obj.get_total_quantity()