from django.contrib import admin
from django.utils.html import format_html
from unfold.admin import ModelAdmin, TabularInline
from unfold.decorators import action, display
from .models import (
    Product, Category, CurrencyPrice, ProductMedia, 
    Collection, Order, OrderItem, StoreConfiguration, UserProfile
)

# --- 🎯 INLINES ---

class CurrencyPriceInline(TabularInline):
    model = CurrencyPrice
    extra = 1
    tab = True


class ProductMediaInline(TabularInline):
    model = ProductMedia
    extra = 1
    tab = True


class OrderItemInline(TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ('product', 'size', 'stitching_selected', 'price', 'quantity', 'get_item_subtotal')
    can_delete = False

    @display(description="Line Subtotal")
    def get_item_subtotal(self, obj):
        if obj.price and obj.quantity:
            return f"{obj.price * obj.quantity:.2f} SEK"
        return "0.00 SEK"


# --- 👕 PRODUCTION CLOTHING CATALOG DASHBOARD ---

@admin.register(Product)
class CustomProductAdmin(ModelAdmin):
    list_display = (
        "get_thumbnail_preview",
        "name", 
        "brand_name", 
        "category", 
        "product_id_sku", 
        "get_stock_status", 
        "fabric_type", 
        "stitching_type"
    )
    list_display_links = ("get_thumbnail_preview", "name")
    list_filter = ("category", "collection", "fabric_type", "stitching_type", "brand_name")
    search_fields = ("name", "brand_name", "product_id_sku", "description")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [CurrencyPriceInline, ProductMediaInline]
    ordering = ("-date_added",)
    list_per_page = 20  # ⚡ Fast loading for thousands of items

    fieldsets = (
        ("📌 Product Identity & Classification", {
            "fields": (
                ("name", "slug"),
                ("category", "collection"),
                ("brand_name", "product_id_sku"),
            )
        }),
        ("🧵 Garment Specifications", {
            "fields": (
                ("fabric_type", "stitching_type"),
                ("color_type", "material_type"),
                ("lining_attached", "size_options"),
            )
        }),
        ("🖼️ Media & Shipping", {
            "fields": (
                ("image", "thumbnail"),
                ("shipping_badge_text", "shipping_est_days"),
            )
        }),
        ("📦 Inventory", {
            "fields": ("stock",)
        }),
        ("📜 Description & Disclaimers", {
            "classes": ("collapse",),
            "fields": ("description", "disclaimer"),
        }),
    )

    @display(description="Image")
    def get_thumbnail_preview(self, obj):
        thumb = obj.get_thumbnail()
        if thumb:
            return format_html('<img src="{}" style="width:36px; height:46px; object-fit:cover; border-radius:6px;" />', thumb)
        return "No Image"

    @display(
        description="Stock Level",
        label={
            "Out of Stock": "danger",
            "Low Stock": "warning",
            "In Stock": "success",
        }
    )
    def get_stock_status(self, obj):
        if obj.stock <= 0:
            return "Out of Stock"
        elif obj.stock < 5:
            return "Low Stock"
        return "In Stock"


# --- 🗂️ CATEGORIES & COLLECTIONS ---

@admin.register(Category)
class CustomCategoryAdmin(ModelAdmin):
    list_display = ("name", "parent", "slug", "get_product_count")
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}
    list_per_page = 20

    def get_product_count(self, obj):
        return obj.products.count()
    get_product_count.short_description = "Active Products"


@admin.register(Collection)
class CustomCollectionAdmin(ModelAdmin):
    list_display = ("name", "is_active", "slug", "get_product_count")
    list_filter = ("is_active",)
    list_editable = ("is_active",)
    prepopulated_fields = {"slug": ("name",)}
    list_per_page = 20

    def get_product_count(self, obj):
        return obj.products.count()
    get_product_count.short_description = "Products in Catalog"


# --- 💳 SHOPIFY-STYLE ORDER FULFILLMENT ---

@admin.register(Order)
class CustomOrderAdmin(ModelAdmin):
    list_display = (
        "id", 
        "get_customer_name", 
        "email", 
        "phone", 
        "formatted_total", 
        "get_payment_badge", 
        "created_at"
    )
    list_filter = ("is_paid", "created_at")
    search_fields = ("id", "first_name", "last_name", "email", "phone", "address", "zipcode", "place")
    inlines = [OrderItemInline]
    ordering = ("-created_at",)
    list_per_page = 25 # ⚡ Smoothly handles 10,000+ orders

    @display(description="Customer")
    def get_customer_name(self, obj):
        return f"{obj.first_name} {obj.last_name}".strip() or "Guest"

    @display(description="Total")
    def formatted_total(self, obj):
        return f"{obj.total_amount:.2f} SEK"

    # 🌟 Color-coded badges for Paid vs COD Pending
    @display(
        description="Payment Status",
        label={
            True: "success",    # Green badge for Paid
            False: "warning",   # Amber badge for COD Pending
        }
    )
    def get_payment_badge(self, obj):
        return True if obj.is_paid else False

    actions = ["mark_as_paid", "mark_as_unpaid"]

    @action(description="✅ Mark selected as Paid")
    def mark_as_paid(self, request, queryset):
        count = queryset.update(is_paid=True)
        self.message_user(request, f"{count} orders updated to Paid.")

    @action(description="⚠️ Mark selected as COD Pending")
    def mark_as_unpaid(self, request, queryset):
        count = queryset.update(is_paid=False)
        self.message_user(request, f"{count} orders updated to COD Pending.")

    def has_delete_permission(self, request, obj=None):
        if not request.user.is_superuser and obj and obj.is_paid:
            return False
        return super().has_delete_permission(request, obj)


# --- 🔗 SUPPORT & CONFIGURATION ---

@admin.register(CurrencyPrice)
class CurrencyPriceAdmin(ModelAdmin):
    list_display = ("product", "currency", "price", "original_price")
    list_filter = ("currency",)
    search_fields = ("product__name", "currency")


@admin.register(ProductMedia)
class ProductMediaAdmin(ModelAdmin):
    list_display = ("product", "media_type", "title", "order")
    list_filter = ("media_type",)


@admin.register(OrderItem)
class OrderItemAdmin(ModelAdmin):
    list_display = ("order", "product", "size", "stitching_selected", "price", "quantity")


@admin.register(StoreConfiguration)
class StoreConfigurationAdmin(ModelAdmin):
    list_display = ("brand_name", "brand_tagline")
    list_display_links = ("brand_name",)

    def has_add_permission(self, request):
        if StoreConfiguration.objects.exists():
            return False
        return True

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(UserProfile)
class UserProfileAdmin(ModelAdmin):
    list_display = ("user", "phone", "place", "zipcode")
    search_fields = ("user__username", "user__email", "phone", "place")