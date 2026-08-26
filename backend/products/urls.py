from django.urls import path
from rest_framework.authtoken.views import obtain_auth_token
from . import views
from .views import CartView, CartItemDetailView

urlpatterns = [
    # 🌟 Store Dynamic Branding Configuration Asset Endpoint
    path('store-config/', views.StoreConfigurationViewSet.as_view({'get': 'list'}), name='store_config'),

    # Product Catalog Endpoints
    path('products/', views.LatestProductsList.as_view(), name='products_list'),
    path('latest-products/', views.LatestProductsList.as_view(), name='latest_products'),
    path('categories/', views.CategoryList.as_view(), name='categories_list'),
    path('products/category/<slug:category_slug>/', views.CategoryProducts.as_view(), name='category_products'),
    path('products/<slug:slug>/', views.ProductDetail.as_view(), name='product_detail'),

    # 🛒 Cart Management Endpoints
    path('cart/', CartView.as_view(), name='cart'),
    path('cart/item/<int:item_id>/', CartItemDetailView.as_view(), name='cart_item_detail'),

    # 💳 Checkout & Order Endpoints
    path('checkout/', views.checkout, name='checkout'),
    path('confirm-checkout/', views.confirm_checkout, name='confirm_checkout'),
    path('stripe-key/', views.stripe_key, name='stripe_key'),
    path('orders/', views.get_orders, name='get_orders'),

    # 🔑 Authentication Endpoints
    path('register/', views.register_user, name='register_user'),
    path('login/', obtain_auth_token, name='login_token'), 
    path('profile/', views.my_profile, name='my_profile'),
]