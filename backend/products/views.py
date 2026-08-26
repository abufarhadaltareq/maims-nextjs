import stripe
import os
from decimal import Decimal
from django.conf import settings
from django.http import Http404
from rest_framework.views import APIView
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status, viewsets
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from .models import Category, Order, OrderItem, Product, UserProfile, StoreConfiguration, Cart, CartItem
from .serializers import CategorySerializer, OrderSerializer, ProductSerializer, UserProfileSerializer, StoreConfigurationSerializer, CartSerializer, CartItemSerializer
from rest_framework.authentication import SessionAuthentication
from django.views.decorators.csrf import csrf_exempt
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from django.core.mail import send_mail


# 🔑 Make sure STRIPE_SECRET_KEY is added to your settings.py
stripe.api_key = getattr(settings, 'STRIPE_SECRET_KEY', '')
STRIPE_PUBLISHABLE_KEY = getattr(settings, 'STRIPE_PUBLISHABLE_KEY', '')

class CsrfExemptSessionAuthentication(SessionAuthentication):
    def enforce_csrf(self, request):
        return  # Skip CSRF form check for Next.js API calls
# --- 🌟 PRODUCT VIEWS ---

class LatestProductsList(APIView):
    permission_classes = [AllowAny]

    def get(self, request, format=None):
        category_slug = request.query_params.get('category', '').strip()
        
        print(f"\n--- DEBUG: Incoming category filter slug: '{category_slug}' ---")

        if category_slug and category_slug != 'undefined':
            try:
                category = Category.objects.get(slug=category_slug)
                products = Product.objects.filter(category=category)
                print(f"--- DEBUG: Found category! Returning {products.count()} items. ---\n")
            except Category.DoesNotExist:
                print(f"--- DEBUG: Category slug '{category_slug}' not found in Database! ---\n")
                return Response([]) 
        else:
            products = Product.objects.all()
            print(f"--- DEBUG: No filter. Returning all {products.count()} inventory items. ---\n")

        serializer = ProductSerializer(products, many=True)
        return Response(serializer.data)

    
class ProductDetail(APIView):
    """
    Handles fetching data for an individual product's detail page.
    """
    permission_classes = [AllowAny]

    def get(self, request, slug, format=None):
        try:
            product = Product.objects.get(slug=slug)
            serializer = ProductSerializer(product)
            return Response(serializer.data)
        except Product.DoesNotExist:
            raise Http404


class CategoryList(APIView):
    """
    Lists only top-level product categories for the main navigation array.
    Subcategories and grandchildren are nested cleanly via the serializer tree.
    """
    permission_classes = [AllowAny]

    def get(self, request, format=None):
        categories = Category.objects.filter(parent__isnull=True)
        serializer = CategorySerializer(categories, many=True)
        return Response(serializer.data)


class CategoryProducts(APIView):
    """
    Returns products for a selected category.
    """
    permission_classes = [AllowAny]

    def get(self, request, category_slug, format=None):
        try:
            category = Category.objects.get(slug=category_slug)
        except Category.DoesNotExist:
            raise Http404

        products = Product.objects.filter(category=category)
        serializer = ProductSerializer(products, many=True)
        return Response(serializer.data)


# --- 💳 CHECKOUT & ORDER VIEWS ---

@csrf_exempt
@api_view(['POST'])
@permission_classes([AllowAny])
@authentication_classes([CsrfExemptSessionAuthentication])
def checkout(request):
    data = request.data
    
    try:
        total_amt = data.get('total_amount', '0.00')
        amount_in_cents = int(float(total_amt) * 100)
        
        # 1. Handle Stripe Key gracefully (uses test mock if key not set)
        stripe_key = getattr(settings, 'STRIPE_SECRET_KEY', '')
        client_secret = "mock_secret_test_key"
        intent_id = "mock_intent_id_123"

        if stripe_key and stripe_key.startswith('sk_'):
            stripe.api_key = stripe_key
            intent = stripe.PaymentIntent.create(
                amount=amount_in_cents,
                currency='eur',
                automatic_payment_methods={'enabled': True},
                receipt_email=data.get('email'),
                metadata={'customer_email': data.get('email')}
            )
            client_secret = intent.client_secret
            intent_id = intent.id

        # 2. Create Order in Database
        order_user = request.user if request.user.is_authenticated else None

        order = Order.objects.create(
            user=order_user,
            first_name=data.get('first_name', ''),
            last_name=data.get('last_name', ''),
            email=data.get('email', ''),
            phone=data.get('phone', ''),
            address=data.get('address', ''),
            zipcode=data.get('zipcode', ''),
            place=data.get('place', ''),
            total_amount=Decimal(str(total_amt)),
            stripe_payment_intent_id=intent_id,
            is_paid=False
        )

        # 3. Create Order Items safely
        for item in data.get('items', []):
            product_val = item.get('product_id') or item.get('product')
            if isinstance(product_val, dict):
                product_id = product_val.get('id')
            else:
                product_id = product_val

            if product_id:
                product = Product.objects.get(id=product_id)
                item_price = item.get('price') or product.get_unit_price()

                OrderItem.objects.create(
                    order=order,
                    product=product,
                    size=item.get('selectedSize') or item.get('size', 'M'),
                    price=Decimal(str(item_price)),
                    quantity=item.get('quantity', 1)
                )

        return Response({
            'client_secret': client_secret,
            'order_id': order.id
        }, status=status.HTTP_201_CREATED)

    except Exception as e:
        print("Backend Checkout Error:", str(e))
        return Response(
            {'error': f'Checkout Error: {str(e)}'}, 
            status=status.HTTP_400_BAD_REQUEST
        )

@api_view(['GET', 'PUT'])
@permission_classes([IsAuthenticated])
def my_profile(request):
    profile, created = UserProfile.objects.get_or_create(user=request.user)
    
    if request.method == 'GET':
        serializer = UserProfileSerializer(profile)
        return Response(serializer.data)
        
    elif request.method == 'PUT':
        serializer = UserProfileSerializer(profile, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def register_user(request):
    data = request.data
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')
    
    if not username or not email or not password:
        return Response(
            {'error': 'Please provide a username, email, and password.'}, 
            status=status.HTTP_400_BAD_REQUEST
        )
        
    if User.objects.filter(username=username).exists():
        return Response({'error': 'This username is already taken.'}, status=status.HTTP_400_BAD_REQUEST)
        
    if User.objects.filter(email=email).exists():
        return Response({'error': 'An account with this email already exists.'}, status=status.HTTP_400_BAD_REQUEST)
        
    try:
        user = User.objects.create_user(username=username, email=email, password=password)
        token = Token.objects.create(user=user)
        
        return Response({
            'token': token.key,
            'username': user.username
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        print("Registration Error:", str(e))
        return Response({'error': 'Failed to create user.'}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_orders(request):
    orders = Order.objects.filter(user=request.user).order_by('-id')
    serializer = OrderSerializer(orders, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
def stripe_key(request):
    publishable_key = STRIPE_PUBLISHABLE_KEY
    if not publishable_key:
        return Response({'error': 'Stripe publishable key not configured.'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    return Response({'publishableKey': publishable_key})

@csrf_exempt
@api_view(['POST'])
@permission_classes([AllowAny])
@authentication_classes([CsrfExemptSessionAuthentication])
def confirm_checkout(request):
    order_id = request.data.get('order_id')
    payment_method = request.data.get('payment_method', 'cod')
    payment_intent_id = request.data.get('payment_intent_id', '')

    if not order_id:
        return Response({'error': 'Missing order_id.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        order = Order.objects.get(id=order_id)
    except Order.DoesNotExist:
        return Response({'error': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

    # 1. Update Order Status
    if payment_method == 'cod':
        order.is_paid = False  # Cash on Delivery (Pending cash payment)
    else:
        order.is_paid = True

    order.save()

    # 2. Deduct Inventory Stock
    for item in order.items.all():
        product = item.product
        if product.stock >= item.quantity:
            product.stock = max(product.stock - item.quantity, 0)
            product.save()

    # 3. Clear Database Cart
    try:
        cart = get_or_create_cart(request)
        cart.items.all().delete()
    except Exception as cart_err:
        print("Cart clearing note:", str(cart_err))

    # 4. 📧 Send Confirmation Email to Customer & Admin
    try:
        subject = f"Order Confirmation #{order.id} - MAIMS"
        body = f"Hi {order.first_name},\n\nThank you for your order #{order.id}!\nTotal Amount: {order.total_amount} SEK\nDelivery Address: {order.address}, {order.place}\nPayment Method: {'Cash on Delivery' if payment_method == 'cod' else 'Card'}\n\nWe are preparing your package now!"
        
        send_mail(
            subject,
            body,
            'noreply@maims.app',
            [order.email],
            fail_silently=True
        )
    except Exception as mail_err:
        print("Email note:", str(mail_err))

    serializer = OrderSerializer(order)
    return Response({'order': serializer.data, 'message': 'Order confirmed!'})



# --- 🏪 STORE CONFIGURATION VIEWSET ---

class StoreConfigurationViewSet(viewsets.ViewSet):
    """
    Returns the dynamic global configuration for the application.
    """
    permission_classes = [AllowAny]

    def list(self, request):
        config = StoreConfiguration.objects.first()
        if not config:
            return Response({
                "brand_name": "MAIMS", 
                "brand_tagline": "STUDIO", 
                "logo": None
            })
        serializer = StoreConfigurationSerializer(config, context={'request': request})
        return Response(serializer.data)


# --- 🛒 CART MANAGEMENT VIEWS ---

def get_or_create_cart(request):
    currency = request.GET.get('currency', 'USD')
    
    # Ensure session exists
    if not request.session.session_key:
        request.session.create()
    session_key = request.session.session_key

    if request.user.is_authenticated:
        # User cart
        cart, _ = Cart.objects.get_or_create(user=request.user, defaults={'currency': currency})
        
        # 🔑 MERGE GUEST CART IF ONE EXISTS FOR THIS SESSION
        guest_cart = Cart.objects.filter(session_key=session_key, user__isnull=True).first()
        if guest_cart and guest_cart != cart:
            for item in guest_cart.items.all():
                existing_item = CartItem.objects.filter(
                    cart=cart, 
                    product=item.product, 
                    size=item.size, 
                    stitching_selected=item.stitching_selected
                ).first()
                
                if existing_item:
                    existing_item.quantity += item.quantity
                    existing_item.save()
                else:
                    item.cart = cart
                    item.save()
            
            # Delete old guest cart container after transferring items
            guest_cart.delete()
    else:
        # Anonymous Guest cart
        cart, _ = Cart.objects.get_or_create(session_key=session_key, defaults={'currency': currency})

    if cart.currency != currency:
        cart.currency = currency
        cart.save()
        
    return cart


class CartView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = [CsrfExemptSessionAuthentication] 

    def get(self, request):
        cart = get_or_create_cart(request)
        serializer = CartSerializer(cart)
        return Response(serializer.data)

    def post(self, request):
        cart = get_or_create_cart(request)
        product_id = request.data.get('product_id')
        size = request.data.get('size', '')
        stitching = request.data.get('stitching_selected', 'unstitched')
        
        try:
            quantity = int(request.data.get('quantity', 1))
        except (ValueError, TypeError):
            quantity = 1

        if not product_id:
            return Response({'error': 'product_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            product = Product.objects.get(id=product_id)
        except Product.DoesNotExist:
            return Response({'error': 'Product not found'}, status=status.HTTP_404_NOT_FOUND)

        item, created = CartItem.objects.get_or_create(
            cart=cart,
            product=product,
            size=size,
            stitching_selected=stitching,
            defaults={'quantity': quantity}
        )

        if not created:
            item.quantity += quantity
            item.save()

        serializer = CartSerializer(cart)
        return Response(serializer.data, status=status.HTTP_200_OK)


class CartItemDetailView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = [CsrfExemptSessionAuthentication] 

    def patch(self, request, item_id):
        cart = get_or_create_cart(request)
        try:
            item = CartItem.objects.get(id=item_id, cart=cart)
        except CartItem.DoesNotExist:
            return Response({'error': 'Cart item not found'}, status=status.HTTP_404_NOT_FOUND)

        quantity = request.data.get('quantity')
        if quantity is not None:
            try:
                qty_val = int(quantity)
                if qty_val <= 0:
                    item.delete()
                else:
                    item.quantity = qty_val
                    item.save()
            except (ValueError, TypeError):
                pass

        serializer = CartSerializer(cart)
        return Response(serializer.data)

    def delete(self, request, item_id):
        cart = get_or_create_cart(request)
        try:
            item = CartItem.objects.get(id=item_id, cart=cart)
            item.delete()
        except CartItem.DoesNotExist:
            return Response({'error': 'Cart item not found'}, status=status.HTTP_404_NOT_FOUND)

        serializer = CartSerializer(cart)
        return Response(serializer.data)