from django.db import models
from django.contrib.auth.models import User
from django.db.models.signals import post_save 
from django.dispatch import receiver
from django.core.exceptions import ValidationError
from decimal import Decimal
# --- CATEGORY & CATALOG MANAGEMENT ---

class Category(models.Model):
    name = models.CharField(max_length=255)
    slug = models.SlugField()
    parent = models.ForeignKey('self', related_name='children', on_delete=models.CASCADE, blank=True, null=True)
    
    
    class Meta:
        ordering = ('name',)
        verbose_name_plural = 'Categories'
        
    def __str__(self):
        if self.parent:
            return f"{self.parent.name} >> {self.name}"
        return self.name

    # Helper method to safely return category images
    def get_image(self):
        if self.image:
            return self.image.url
        return 'https://placehold.co/150'


class Collection(models.Model):
    # Group items by seasonal catalogs (e.g., "Festive Eid Collection", "Summer '26 Basics")
    name = models.CharField(max_length=255)
    slug = models.SlugField()
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


# --- PRODUCT CONFIGURATION ---

class Product(models.Model):
    STITCHING_CHOICES = [
        ('unstitched', 'Unstitched'),
        ('ready_to_wear', 'Ready to Wear'),
        ('both', 'Available in Both'),
    ]

    FABRIC_CHOICES = [
        ('lawn', 'Lawn'),
        ('silk', 'Silk'),
        ('organza', 'Organza'),
        ('velvet', 'Velvet'),
        ('cotton', 'Cotton'),
        ('chiffon', 'Chiffon'),
        ('other', 'Other Fabric'),
    ]

    category = models.ForeignKey(Category, related_name='products', on_delete=models.CASCADE)
    collection = models.ForeignKey(Collection, related_name='products', on_delete=models.SET_NULL, blank=True, null=True)
    name = models.CharField(max_length=255)
    slug = models.SlugField()
    brand_name = models.CharField(max_length=100, blank=True, null=True, help_text="e.g., Sana Safinaz, Maria.B (Label used for frontend brand filtering)")
    description = models.TextField(blank=True, null=True)
    
    # 🌟 OPTIONAL METADATA FIELDS: Left blank for non-clothing inventory like bags/jewelry
    fabric_type = models.CharField(max_length=50, choices=FABRIC_CHOICES, blank=True, null=True)
    stitching_type = models.CharField(max_length=50, choices=STITCHING_CHOICES, blank=True, null=True)
    material_type = models.CharField(max_length=100, blank=True, null=True, help_text="For jewelry/bags, e.g., 'Gold Plated', 'Genuine Leather'")
    
    stock = models.IntegerField(default=0)
    size_options = models.CharField(max_length=250, blank=True, null=True, help_text='Comma-separated options like S,M,L or One Size')
    image = models.ImageField(upload_to='uploads/', blank=True, null=True)
    thumbnail = models.ImageField(upload_to='uploads/', blank=True, null=True)
    date_added = models.DateTimeField(auto_now_add=True)

    # 🆕 Brand, Styling Details, Specs
    brand_name = models.CharField(max_length=100, default="Maims Original", blank=True)
    fabric_type = models.CharField(max_length=100, blank=True, null=True, help_text="e.g., Lawn, Silk, Organza")
    stitching_type = models.CharField(max_length=100, blank=True, null=True, help_text="e.g., Straight trouser, Ready to Wear")
    color_type = models.CharField(max_length=100, blank=True, null=True, help_text="e.g., Peach Pink, Black")
    lining_attached = models.CharField(max_length=150, default="As shown in picture", blank=True)
    product_id_sku = models.CharField(max_length=50, blank=True, null=True, unique=True, help_text="Unique Product SKU Code")
    disclaimer = models.TextField(default="Actual product color may vary slightly from the image.", blank=True)

    # 🆕 Dynamic Shipping Engine Details
    shipping_badge_text = models.CharField(max_length=30, default="Express", help_text="e.g., Express, Instant")
    shipping_est_days = models.IntegerField(default=2, help_text="Number of delivery arrival buffer calculations days")
    
    class Meta:
        ordering = ('-date_added',)
        
    def __str__(self):
        return self.name

    def get_image(self):
        if self.image:
            return self.image.url
        return ''

    def get_thumbnail(self):
        if self.thumbnail:
            return self.thumbnail.url
        else:
            if self.image:
                return self.image.url
            return ''

    def get_size_options(self):
        if not self.size_options:
            return []
        return [size.strip() for size in self.size_options.split(',') if size.strip()]

    def is_in_stock(self):
        return self.stock > 0

    def get_unit_price(self, currency='USD'):
        # 1. Try exact currency match
        price_obj = CurrencyPrice.objects.filter(product=self, currency=currency).first()
        if price_obj:
            return price_obj.price

        # 2. Fallback to USD
        usd_price = CurrencyPrice.objects.filter(product=self, currency='USD').first()
        if usd_price:
            return usd_price.price

        # 3. Fallback to ANY price for this product
        any_price = CurrencyPrice.objects.filter(product=self).first()
        if any_price:
            return any_price.price

        return Decimal('0.00')


class ProductMedia(models.Model):
    MEDIA_TYPES = [
        ('image', 'Image'),
        ('video', 'Video'),
    ]
    product = models.ForeignKey(Product, related_name='media', on_delete=models.CASCADE)
    media_type = models.CharField(max_length=10, choices=MEDIA_TYPES, default='image')
    title = models.CharField(max_length=150, blank=True)
    file = models.FileField(upload_to='uploads/', blank=True, null=True)
    external_url = models.URLField(blank=True, null=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f"{self.product.name} media #{self.order}"

    def get_url(self):
        if self.file:
            return self.file.url
        return self.external_url or ''


# 🌟 MULTI-CURRENCY CONFIGURATION
class CurrencyPrice(models.Model):
    CURRENCY_CHOICES = [
        ('USD', 'US Dollar ($)'),
        ('EUR', 'Euro (€)'),
        ('SEK', 'Swedish Krona (kr)'),
        ('BDT', 'Bangladeshi Taka (৳)'),
        ('PKR', 'Pakistani Rupee (Rs)'),
    ]
    
    product = models.ForeignKey(Product, related_name='prices', on_delete=models.CASCADE)
    currency = models.CharField(max_length=3, choices=CURRENCY_CHOICES)
    price = models.DecimalField(max_digits=10, decimal_places=2)

    # 🌟 NEW FIELD: Original standard retail price before markdown checks
    original_price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)

    class Meta:
        unique_together = ('product', 'currency')

    def __str__(self):
        return f"{self.currency} {self.price}"


# --- CHECKOUT & ORDER HANDLING ---

class Order(models.Model):
    user = models.ForeignKey(User, related_name='orders', on_delete=models.SET_NULL, blank=True, null=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    email = models.EmailField()
    phone = models.CharField(max_length=20, blank=True, null=True)
    address = models.CharField(max_length=255)
    zipcode = models.CharField(max_length=20)
    place = models.CharField(max_length=100)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    stripe_payment_intent_id = models.CharField(max_length=255, blank=True, null=True)
    is_paid = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Order {self.id} - {self.first_name} {self.last_name}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, related_name='items', on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    size = models.CharField(max_length=50, blank=True, null=True)
    stitching_selected = models.CharField(max_length=50, default='unstitched')
    price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.IntegerField(default=1)

    def __str__(self):
        size_text = f" ({self.size})" if self.size else ''
        return f"{self.quantity} x {self.product.name}{size_text}"


# --- AUTOMATED PROFILES ---

class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    phone = models.CharField(max_length=50, blank=True, null=True)
    address = models.CharField(max_length=255, blank=True, null=True)
    zipcode = models.CharField(max_length=50, blank=True, null=True)
    place = models.CharField(max_length=100, blank=True, null=True)

    def __str__(self):
        return f"Profile for {self.user.username}"


@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    if created:
        UserProfile.objects.create(user=instance)

@receiver(post_save, sender=User)
def save_user_profile(sender, instance, **kwargs):
    instance.profile.save()

class StoreConfiguration(models.Model):
    brand_name = models.CharField(max_length=100, default="MAIMS")
    brand_tagline = models.CharField(max_length=100, default="STUDIO", blank=True)
    logo = models.ImageField(upload_to="brand/", blank=True, null=True, help_text="Upload custom store logo asset")
    
    class Meta:
        verbose_name = "Store Configuration"
        verbose_name_plural = "Store Configuration"

    def clean(self):
        # Enforce singleton behavior: don't allow creating more than one configuration row
        if StoreConfiguration.objects.exists() and not self.pk:
            raise ValidationError("You can only create one Store Configuration instance. Edit the existing one.")

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.brand_name} {self.brand_tagline}".strip()
    

# --- CART MANAGEMENT ---

class Cart(models.Model):
    user = models.ForeignKey(User, related_name='cart', on_delete=models.CASCADE, blank=True, null=True)
    session_key = models.CharField(max_length=40, blank=True, null=True, db_index=True)
    currency = models.CharField(max_length=3, default='USD')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        if self.user:
            return f"Cart ({self.user.username})"
        return f"Guest Cart ({self.session_key})"

    def get_total_price(self):
        return sum(item.get_cost() for item in self.items.all())

    def get_total_quantity(self):
        return sum(item.quantity for item in self.items.all())


class CartItem(models.Model):
    cart = models.ForeignKey(Cart, related_name='items', on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    size = models.CharField(max_length=50, blank=True, null=True)
    stitching_selected = models.CharField(max_length=50, default='unstitched')
    quantity = models.PositiveIntegerField(default=1)

    class Meta:
        unique_together = ('cart', 'product', 'size', 'stitching_selected')

    def __str__(self):
        size_str = f" ({self.size})" if self.size else ""
        return f"{self.quantity} x {self.product.name}{size_str}"

    def get_unit_price(self):
        return self.product.get_unit_price(currency=self.cart.currency)

    def get_cost(self):
        return self.get_unit_price() * self.quantity