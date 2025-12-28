# Web-Admin Business Code Usage Analysis

## Overview
This document lists all places in web-admin where `businessId` is used. These will need to be updated to support business codes.

---

## Key Files Using BusinessId

### 1. **API Layer** (`src/lib/api.ts`)

**Functions:**
- `getCurrentBusinessId()` - Gets business ID from localStorage
- `setBusinessContext(businessId)` - Sets business context
- `getBusinessInfo(businessId?)` - Fetches business info
  - **Line 200**: `api.get(\`/api/business/${targetBusinessId}\`)`
- `updateBusinessSettings(settings, businessId?)` - Updates business settings
  - **Line 208**: `api.put(\`/api/business/${targetBusinessId}/settings\`, settings)`

**API Interceptor:**
- **Line 82-106**: Automatically adds `businessId` query param to API requests
- **Line 40**: Reads from `localStorage.getItem('fc_current_business_id')`
- **Line 63**: Writes to `localStorage.setItem('fc_current_business_id', businessId)`

---

### 2. **Business Context Management**

**Storage:**
- `localStorage.getItem('fc_current_business_id')` - Used throughout
- `localStorage.setItem('fc_current_business_id', businessId)` - Used throughout

**BusinessContext Interface:**
- **Line 12-18**: Contains `businessId: string`

---

### 3. **Pages Using BusinessId**

#### **Owner Pages**

**`src/pages/owner/businesses.tsx`**
- **Line 10**: `businessId: string` in Business type
- **Line 100+**: Multiple API calls using businessId
- Business listing, creation, editing

**`src/pages/owner/api.tsx`**
- API endpoint management
- May reference businessId in endpoints

#### **Admin Settings Pages**

**`src/pages/admin/settings/business.tsx`**
- **Line 6**: `businessId: string` in BusinessSettings interface
- **Line 28**: Initial state has `businessId: ''`
- **Line 61**: `api.get('/api/admin/settings/business')` - Uses context

**`src/pages/admin/settings/communication.tsx`**
- Communication settings
- Uses business context

**`src/pages/admin/settings/payment.tsx`**
- Payment settings
- Uses business context

**`src/pages/admin/settings/print.tsx`**
- Print settings
- Uses business context

**`src/pages/admin/settings/notifications.tsx`**
- Notification settings
- Uses business context

#### **Admin Pages**

**`src/pages/admin/notifications/settings.tsx`**
- **Line 15**: `businessId: string` in NotificationSettings
- **Line 78**: `if (context?.businessId)`
- **Line 88**: `fetch(\`/api/admin/settings/notifications?businessId=${context.businessId}\`)`
- **Line 120**: `businessId: context.businessId` in request body

**`src/pages/admin/communication/usage.tsx`**
- **Line 30**: `businessId: string` prop
- **Line 74**: `const { businessId } = useParams<{ businessId: string }>()`
- **Line 98-101**: Multiple API calls:
  - `/api/business/${businessId}/communication/usage/credits/balance`
  - `/api/business/${businessId}/communication/usage/logs`
  - `/api/business/${businessId}/communication/usage/credits/transactions`
  - `/api/business/${businessId}/communication/usage/summary/monthly`
- **Line 134**: `api.put(\`/api/business/${businessId}/communication/usage/credits/auto-recharge\`)`

**`src/pages/admin/campaigns/lifecycle.tsx`**
- **Line 43**: `businessId: string` prop
- Uses businessId in API calls

**`src/pages/admin/analytics/*.tsx`**
- Multiple analytics pages
- Use business context

**`src/pages/admin/customers/*.tsx`**
- Customer management pages
- Use business context

**`src/pages/admin/orders/*.tsx`**
- Order management pages
- Use business context

#### **Product/Inventory Pages**

**`src/pages/products/*.tsx`**
- Product management
- Uses business context via API interceptor

**`src/pages/categories/*.tsx`**
- Category management
- Uses business context via API interceptor

**`src/pages/inventory/index.tsx`**
- Inventory management
- Uses business context via API interceptor

#### **Order Pages**

**`src/pages/orders/*.tsx`**
- Order listing and management
- Uses business context via API interceptor

#### **Customer Pages**

**`src/pages/customers/*.tsx`**
- Customer management
- Uses business context via API interceptor

---

### 4. **Components Using BusinessId**

**`src/components/RazorpayPayment.tsx`**
- **Line 6**: `businessId: string` prop
- **Line 30, 50, 74**: Uses businessId in API calls

**`src/components/Layout.tsx`**
- May use business context for navigation

**`src/components/NotificationBell.tsx`**
- Uses business context

**`src/components/WidgetRenderer.tsx`**
- Analytics widgets
- May use business context

---

### 5. **Hooks**

**`src/hooks/useBusinessCurrency.ts`**
- Business currency settings
- Uses business context

---

### 6. **SignalR**

**`src/lib/signalr.ts`**
- Real-time updates
- May use businessId for connection groups

---

## API Endpoints Used

All these endpoints use businessId and need to support business codes:

1. `/api/business/${businessId}` - Get business
2. `/api/business/${businessId}/settings` - Update settings
3. `/api/business/${businessId}/communication/usage/*` - Communication usage
4. `/api/admin/settings/*?businessId=${businessId}` - Admin settings
5. All endpoints that use API interceptor (automatically adds businessId)

---

## Update Strategy

### Phase 1: Backend Support (Already Done ✅)
- ✅ Business entity has `BusinessCode` field
- ✅ API endpoint: `GET /api/business/code/{businessCode}`
- ✅ BusinessService supports both ID and code

### Phase 2: Frontend Updates (To Do)

1. **Update API Helper Functions**
   - Modify `getBusinessInfo()` to accept code or ID
   - Add `getBusinessByCode()` function
   - Update API interceptor to handle both

2. **Update Business Context**
   - Store both `businessId` and `businessCode` in context
   - Update `BusinessContext` interface to include `businessCode`
   - Update localStorage keys if needed

3. **Update All API Calls**
   - Replace `/api/business/${businessId}` with code-aware function
   - Update query params to use code when available

4. **Update Pages**
   - Update all pages that use businessId directly
   - Use business code in URLs where appropriate
   - Display business code in UI

5. **Backward Compatibility**
   - Support both GUID and code
   - Auto-detect format (GUID vs code)
   - Fallback to GUID if code not found

---

## Files to Update (Priority Order)

### High Priority
1. `src/lib/api.ts` - Core API functions
2. `src/pages/admin/settings/business.tsx` - Business settings
3. `src/pages/admin/notifications/settings.tsx` - Notification settings
4. `src/pages/admin/communication/usage.tsx` - Communication usage

### Medium Priority
5. `src/pages/owner/businesses.tsx` - Business management
6. `src/components/RazorpayPayment.tsx` - Payment component
7. All admin settings pages

### Low Priority
8. Analytics pages (use context)
9. Product/Category/Inventory pages (use interceptor)
10. Order/Customer pages (use interceptor)

---

## Testing Checklist

- [ ] Business code is displayed in UI
- [ ] API calls work with business code
- [ ] API calls still work with business ID (backward compatibility)
- [ ] Business context loads correctly with code
- [ ] All pages function correctly
- [ ] QR codes work with business code
- [ ] Deep links work with business code

---

## Notes

- Most pages use the API interceptor which automatically adds businessId
- Only a few pages use businessId directly in URLs
- Business context is stored in localStorage
- All API calls go through the axios instance with interceptors

