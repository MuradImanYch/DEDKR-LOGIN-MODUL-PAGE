# DEDKR — DedkrPortalFront (React)

Tam ayrıca frontend layihəsidir. Orijinal Archive/Parcel React layihəsinin LoginPage, ModulesPage, fon şəkilləri, loqo, robot, grid animasiyaları, kart üslubu və keçid animasiyası əsas götürülüb. Köhnə Auth API, Redux, production proxy, support API və modul biznes səhifələri buraya daşınmayıb.

## 1. Lokal quraşdırma

Köhnə DedkrPortalFront qovluğunu backup edin. Yeni qovluğu ayrıca açın, köhnə `src` ilə qarışdırmayın. `package.json` olan qovluqda Windows CMD:

```cmd
set NODE_OPTIONS=--use-system-ca
npm install
npm run typecheck
npm run build
npm run dev
```

Node 24.10.0 və npm 11.16.0 mövcud mühit üçün uyğundur. Birbaşa dependency versiyaları əvvəlki iki arxivdəki lock fayllarından götürülüb. Yeni lock faylını ilk `npm install` yaradır; ilk dəfə `npm ci` etməyin. HTTPS sertifikat yoxlamasını söndürməyin. Port 3000 boş olmalıdır; köhnə portalı Ctrl+C ilə dayandırın. `.env.local` hazırdır, yalnız test ünvanları var. `https://localhost:7130/swagger` açılmalıdır və ASP.NET lokal development sertifikatı Windows-da etibarlı olmalıdır. Gərəkərsə `dotnet dev-certs https --trust` (Developer PowerShell).

## 2. Keycloak

Mövcud `dedkr-portal` client-i, `dedkr-prod` realm-i. `http://localhost:3000/` valid redirect və post logout redirect, `http://localhost:3000` web origin olmalıdır. Standard flow, public client, PKCE S256. `dedkr-identity-api` audience və `permissions` mapper mövcud konfiqurasiya üzrə saxlanır. `dedkr-archive-parcel` ayrı client-dir; portal üçün onu istifadə etmirik.

React giriş səhifəsi orijinal dizayndadır, lakin şifrəni React toplamır; `Daxil olun` real Keycloak login formuna yönləndirir. `check-sso` aktivdir, mövcud sessiya varsa avtomatik tanınır. Access/refresh token yalnız adapterin yaddaşında saxlanılır. 401 backend xətası avtomatik logout/login dövrü başlatmır; istifadəçiyə Retry/Çıxış verilir. Retry tokeni bir dəfə məcburi yeniləyir. Token refresh olduqda profil və kataloq yenilənir. Sessiya iframe-i deaktivdir, digər tab-da logout növbəti refresh zamanı aşkar edilə bilər. Modul açarkən token URL-ə əlavə edilmir; modul öz Keycloak client-i ilə SSO edir.

## 3. Tətbiqlərin göstərilməsi (VACİB)

`GET /api/v1/auth/me` → istifadəçi profili və permissions. `GET /api/v1/applications/me` → server tərəfindən seçilmiş aktiv, görünən və icazəli tətbiqlər. Əlavə frontend yoxlaması `.access` permission, enabled/visible/maintenance və təhlükəsiz URL-ni nəzərə alır. Heç bir tətbiq sırf statik siyahıdan göstərilmir. Rəqəmsal arxiv və Qonşu sərhədlər üçün orijinal görünüş, digər kataloq tətbiqləri üçün ümumi kart dizaynı istifadə edilir. Yeni tətbiqlər üçün kod dəyişmədən kataloq qeydiyyatı və permission kifayətdir (modulun öz SSO inteqrasiyası ayrıca tələb olunur).

Əvvəl SSMS-də `DEDKR_IDENTITY_DB.dbo.applications` boş idi. Bu səbəbdən ilk login-də kartlar görünməyə bilər. Portalın frontend-i bunu saxta kartlarla əvəz etmir. Əvvəlki `DEDKR.Archive.Parcel.Keycloak.Integration.zip` paketindəki **yalnız mərkəzi backend** yeniləməsini `DEDKR.Identity.WebAPI`-yə tətbiq edin, `Program.cs` proxy/JWT düzəlişini qoruyun. Oradakı `appsettings.ExternalModules.fragment.json` bölmələrini birləşdirin (mövcud secret/connection string-i silməyin). `ExternalModules` test URL-ləri:

- `digital-archive`: `http://localhost:3700/`
- `parcel-neighbors`: `http://localhost:3700/serhed/tarixce`

`testuser`-də `applications.manage` varsa, modul ekranında dişli işarəsi → Tətbiq kataloqu → hər bir client üçün Import. Alternativ: Swagger-də `POST /api/v1/applications/import/digital-archive` və `POST /api/v1/applications/import/parcel-neighbors` (admin access token ilə). Bu əməliyyatlar əvvəlki external module read-only import kodu ilə yalnız mərkəzi Identity kataloquna qeyd edir; mövcud modul client-lərini Adopt etməyin. Backend yeniləməsi tətbiq edilməyibsə, importu icra etməyin. Admin REST service account/proxy konfiqurasiyası düzgün olmalıdır. `dedkr-archive-parcel` ortaq SPA client-i kataloqa import edilmir.

Bu portal əsasən login/modul seçimi üçündür. Köhnə portalın bütün User/Role/Application CRUD admin ekranları bu React versiyasına daşınmayıb; backend endpoint-ləri qalır, user/role assignment Keycloak konsolundan aparılır. Kataloq importu üçün minimal admin ekranı var.

## 4. İstəyə bağlı: Keycloak formunun görünüşü

`keycloak-theme/dedkr-portal` əlavə olaraq real username/password formunun DƏDKR dizaynına uyğun CSS theme nümunəsidir (React hissəsinin çalışması üçün tələb olunmur). Keycloak-ın öz təhlükəsiz formu və OTP/required action template-ləri saxlanır. Tam piksel eyniliyi iddiası yoxdur və canlı serverdə test edilməyib. Test realm/client-ə tətbiq etmək üçün icazəli administrator həmin qovluğu Windows Server-də Keycloak quraşdırmasının `themes/` altına köçürür, ehtiyac olarsa planlı restart edir, **yalnız** `dedkr-portal` client Settings → Login theme olaraq `dedkr-portal` seçir. Realm-wide theme dəyişməyin. Geri qaytarmaq üçün həmin client Login theme default/Choose vəziyyətinə qaytarılır. Serverdə heç nə avtomatik dəyişmir. Mövcud production sistemlərə təsir varsa tətbiq etməyin.

## 5. Test planı

1. Portal login → `/auth/me` 200 → `/applications/me` 200.
2. Kataloqda iki aktiv imported entry olduqda `testuser` → iki kart; `user` → yalnız arxiv; icazəsiz hesab → boş ekran. Mərkəzi permission-lar üçün ayrıca portal tokeni Evaluate edin.
3. Permission dəyişdikdən sonra Yenilə düyməsi və ya token refresh ilə kartlar yenilənir. Backend özü authorization tətbiq etməlidir; kartın gizlənməsi security boundary deyil.
4. Modul kartı yalnız lokal modul frontend/backend və test DB bağlantıları hazır olduqda açılır. `localhost:3700` işləmirsə portal kartı görünsə belə SSO testi keçməyəcək. Production DB-lərə toxunmayın; connection string/proxy-lər ayrıca yoxlanmalıdır.
5. Logout, re-login, refresh və 401 halını test edin. Development mühitində HTTP Keycloak yalnız təsdiqlənmiş daxili test üçündür; production-da HTTPS lazımdır.

## 6. Yoxlama məhdudiyyətləri

Bu mühitdən npm registry DNS bağlantısı alınmadı (EAI_AGAIN); tam `npm install`, typecheck, Vite build, real Keycloak və Identity API testləri aparılmadı. TypeScript sintaksis yoxlaması və lokal modul filtrləmə testləri aparılıb. Keycloak theme canlı serverdə yoxlanmayıb. Heç bir database migration və server konfiqurasiya dəyişikliyi icra edilməyib.
