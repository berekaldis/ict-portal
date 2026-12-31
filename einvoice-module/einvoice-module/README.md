# E-Invoice ሞጁል

በካምፓኒው ሲስተም ውስጥ የሚገባ የEstablishment መመዝገቢያ፦ መጨመር፣ ማስተካከል፣ መሰረዝ፣ መመለስ፣ መፈለግ።

**ማሳሰቢያ፦** ይህ የውስጥ መዝገብ ነው። እዚህ የሚደረግ ለውጥ በገቢዎች ሚኒስቴር (MOR) ፖርታል ላይ ምንም አይቀይርም።

## መሞከር
Node.js 22.13 ወይም ከዚያ በላይ ያስፈልጋል።

    node server.js

ከዚያ http://localhost:4100 ይክፈቱ። መጀመሪያ ሲነሳ `seed.json` ላይ ያሉትን 35 ቅርንጫፎች ያስገባል። መረጃው `einvoice.db` ውስጥ ይቀመጣል።

## ወደ ሲስተሙ ማስገባት
1. **Navigation፦** በሲስተሙ ሜኑ ላይ ይጨምሩ፦ `<a href="/e-invoice">E-Invoice</a>`
2. **ገጹ፦** `/e-invoice` ገጽ ላይ ይህን ያስገቡ፦

       <link rel="stylesheet" href="/einvoice.css">
       <div id="e-invoice"></div>
       <script src="/validate.js"></script>
       <script src="/einvoice.js"></script>
       <script>EInvoice.mount(document.getElementById('e-invoice'));</script>

3. **API፦** ሲስተሙ Node ከሆነ፦

       const { createHandler, openDb } = require('./einvoice-module/server.js');
       const einvoice = createHandler({
         db: openDb('einvoice.db'),
         authorize: req => req.user?.canManageEInvoice ? req.user.name : null
       });
       // Express: ከ express.json() በፊት ያስቀምጡ
       app.use((req, res, next) => req.path.startsWith('/api/einvoice/') ? einvoice(req, res) : next());

   `authorize` የግድ ከሲስተሙ Login ጋር መገናኘት አለበት። ከላይ ያለው `req.user` ምሳሌ ነው፤ Login ያለው middleware ከዚህ በፊት መሆን አለበት።

## API
| Method | አድራሻ | ተግባር |
|---|---|---|
| GET | /api/einvoice/establishments | ዝርዝር (የተሰረዙትን ጨምሮ) |
| POST | /api/einvoice/establishments | አዲስ |
| GET / PUT / DELETE | /api/einvoice/establishments/{id} | ማየት / ማስተካከል / መሰረዝ |
| POST | /api/einvoice/establishments/{id}/restore | የተሰረዘ መመለስ |

ስህተት ሲኖር፦ `{ "error": "...", "fields": { "phone": "..." } }` (422)።
ሲስተሙ PHP፣ .NET ወይም ሌላ ከሆነ፣ ይህንኑ API በዚያ ቋንቋ ከጻፉ ገጹ ሳይቀየር ይሠራል።

## MySQL / SQL Server
- MySQL፦ `AUTOINCREMENT` → `AUTO_INCREMENT`፣ `TEXT` → `VARCHAR(200)` (`note` → `VARCHAR(1000)`)። `WHERE` ያለው index ስለማይደገፍ የSource Number ድግግሞሽ በኮዱ ይፈተሻል።
- SQL Server፦ `AUTOINCREMENT` → `IDENTITY(1,1)`፣ `TEXT` → `NVARCHAR(200)` (`note` → `NVARCHAR(1000)`)፣ `CREATE ... IF NOT EXISTS` ያውጡ።

## ደንቦች
- Establishment No እና Source Number አይደገሙም።
- ስልክ በ251 የሚጀምር 12 አሃዝ፤ Source Number 10 ቁምፊ (0-9፣ A-F)።
- መሰረዝ መዝገቡን አያጠፋም፤ "የተሰረዙ" ውስጥ ይቆያል።
