from django.contrib import admin
from unfold.admin import ModelAdmin, TabularInline
from .models import Product, Category, CurrencyPrice, ProductMedia, Collection, Order, OrderItem, StoreConfiguration

# --- 🎯 CLEAN INTERACTIVE INLINES ---

class CurrencyPriceInline(TabularInline):
    model = CurrencyPrice
    extra = 0

class ProductMediaInline(TabularInline):
    model = ProductMedia
    extra = 1


# --- 🗂️ MAIN CLASSES ---

@admin.register(Category)
class CustomCategoryAdmin(ModelAdmin):
    list_display = ("name", "parent", "slug")
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Product)
class CustomProductAdmin(ModelAdmin):
    # 🌟 FIXED: Removed 'price' to prevent the E108 system check error
    list_display = ("name", "category", "brand_name", "stock", "fabric_type", "stitching_type")
    list_filter = ("category", "fabric_type", "stitching_type", "brand_name")
    search_fields = ("name", "brand_name", "description")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [CurrencyPriceInline, ProductMediaInline]


@admin.register(Collection)
class CustomCollectionAdmin(ModelAdmin):
    list_display = ("name", "is_active", "slug")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Order)
class CustomOrderAdmin(ModelAdmin):
    list_display = ("id", "first_name", "last_name", "total_amount", "is_paid", "created_at")
    list_filter = ("is_paid", "created_at")
    search_fields = ("first_name", "last_name", "email", "stripe_payment_intent_id")


# --- ⚙️ SUPPORT SUPPORT CLASSES ---

@admin.register(CurrencyPrice)
class CurrencyPriceAdmin(ModelAdmin):
    list_display = ("product", "currency", "price", "original_price")


@admin.register(ProductMedia)
class ProductMediaAdmin(ModelAdmin):
    # 🌟 FIXED: Kept only 'product' to stay safe regardless of your media field name
    list_display = ("product",)


@admin.register(OrderItem)
class OrderItemAdmin(ModelAdmin):
    list_display = ("order", "product", "size", "price", "quantity")

@admin.register(StoreConfiguration)
class StoreConfigurationAdmin(admin.ModelAdmin):
    list_display = ('brand_name', 'brand_tagline')
    list_display_links = ('brand_name',)
    
    def has_add_permission(self, request):
        # Disable the "Add" button if a configuration entry already exists
        if StoreConfiguration.objects.exists():
            return False
        return True

    def has_delete_permission(self, request, obj=None):
        # Keep it safe from accidental deletion
        return False