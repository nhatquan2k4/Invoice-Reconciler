# Hệ thống Invoice Reconciler - Giải thích chi tiết

## Tổng quan

Hệ thống Invoice Reconciler là ứng dụng web tự động đối chiếu hóa đơn (invoice) với hợp đồng (contract) bằng AI. Hệ thống sử dụng LlamaIndex Cloud API để parse PDF thành markdown và OpenAI để phân tích, so sánh nội dung.

---

## Kiến trúc hệ thống

### Công nghệ sử dụng

- **Frontend**: Next.js (React)
- **API**: Next.js API Routes
- **AI Services**:
  - LlamaIndex Cloud (Parse PDF, Vector Search)
  - OpenAI GPT-4o và o3-mini (LLM analysis)
- **Storage**: LocalStorage (demo purposes)

---

## Quy trình hoạt động chi tiết

### **PHẦN 1: KHỞI TẠO HỆ THỐNG**

#### Bước 1.1: Đăng nhập (Authentication)

**File liên quan**: `Login.tsx`, `api/auth/validate/route.ts`

**Cách thức hoạt động**:

1. User nhập LlamaIndex Cloud API key vào form đăng nhập
2. Hệ thống gửi API key đến endpoint `/api/auth/validate`
3. Backend gọi LlamaIndex API endpoint `/api/v1/projects/current` để validate key
4. Nếu key hợp lệ, API trả về:
   - `project_id`: ID của project trên LlamaIndex Cloud
   - `organization_id`: ID của organization
5. Frontend lưu các thông tin vào localStorage:
   - `apiKey`
   - `project_id`
   - `organization_id`
6. Chuyển user đến trang chính

**Mục đích**: Xác thực user và lấy thông tin cần thiết để giao tiếp với LlamaIndex Cloud API

---

#### Bước 1.2: Khởi tạo Index (Pipeline)

**File liên quan**: `page.tsx`, `api/initialize/route.ts`

**Cách thức hoạt động**:

1. Sau khi đăng nhập thành công, tự động gọi `/api/initialize`
2. Backend kiểm tra xem đã có pipeline tên "Invoicer Index" chưa:
   - Gọi API `GET /api/v1/pipelines?pipeline_name=Invoicer Index`
   - Nếu tìm thấy → trả về `index_id` của pipeline hiện có
3. Nếu chưa có pipeline, tạo mới:
   - Tìm embedding model config (hoặc dùng default)
   - Tạo pipeline mới với config:
     ```
     name: "Invoicer Index"
     transform_config: {mode: "auto"}
     data_sink_id: null
     ```
   - Trả về `index_id` của pipeline vừa tạo
4. Frontend lưu `index_id` vào localStorage

**Mục đích**: Tạo một pipeline (index) trên LlamaIndex Cloud để lưu trữ và tìm kiếm contracts dưới dạng vector embeddings

---

### **PHẦN 2: QUẢN LÝ HỢP ĐỒNG (CONTRACTS)**

#### Bước 2.1: Upload Contract Files

**File liên quan**: `ContractUpload.tsx`, `api/contracts/upload/route.ts`

**Cách thức hoạt động**:

1. User chọn/drag-drop file PDF hợp đồng
2. Frontend tạo FormData và gửi đến `/api/contracts/upload`
3. Backend thực hiện 2 bước:

   **Bước 3a: Upload file lên LlamaIndex Storage**
   - Với mỗi file, gọi API `POST /api/v1/files`
   - Gửi file dưới dạng multipart/form-data
   - Nhận về `file_id` cho mỗi file

   **Bước 3b: Gắn file vào Pipeline**
   - Gọi API `PUT /api/v1/pipelines/{index_id}/files`
   - Gửi danh sách `file_id` vừa nhận được
   - LlamaIndex tự động:
     - Parse PDF thành text/markdown
     - Tạo embeddings (vector representations)
     - Lưu vào vector database của pipeline

**Mục đích**: Lưu trữ contracts để có thể search/retrieve sau này khi cần đối chiếu với invoice

---

#### Bước 2.2: Tự động đặt tên Contract

**File liên quan**: `ContractsList.tsx`, `api/contracts/setname/route.ts`

**Cách thức hoạt động**:

1. Hệ thống tự động poll (mỗi 5 giây) để lấy danh sách contracts
2. Gọi API `GET /api/contracts/list` để lấy tất cả documents trong pipeline
3. Với mỗi contract chưa có `friendlyName`:
   - Gọi `/api/contracts/setname?contract_id={id}`
   - Backend fetch full text của contract
   - Sử dụng OpenAI GPT-4o để đọc contract và tạo tên thân thiện:
     - Prompt: "Đọc hợp đồng này và tạo tên dễ nhớ dựa trên công ty phát hành"
     - VD: "Acme Corp - Service Agreement"
   - Update metadata của document với `friendlyName`
4. Hiển thị danh sách contracts với tên đã được đặt

**Mục đích**: Tạo tên dễ đọc cho contracts thay vì hiển thị tên file gốc

---

### **PHẦN 3: XỬ LÝ HÓA ĐƠN (INVOICES)**

#### Bước 3.1: Upload Invoice Files

**File liên quan**: `InvoiceUpload.tsx`, `api/invoices/upload/route.ts`

**Cách thức hoạt động**:

1. User chọn/drag-drop file PDF invoice
2. Frontend tạo FormData và gửi đến `/api/invoices/upload`
3. Với mỗi file invoice:
   - Gọi LlamaParse API `POST /api/v1/parsing/upload`
   - Upload file để parse
   - Nhận về `job_id` (ID để track tiến trình parsing)
4. Trả về danh sách `{fileName, job_id}` cho frontend
5. Frontend lưu vào state với status = `'pending'`

**Mục đích**: Bắt đầu quá trình parse invoice PDF thành markdown để có thể phân tích bằng LLM

---

#### Bước 3.2: Polling - Kiểm tra trạng thái Parse

**File liên quan**: `InvoiceUpload.tsx`, `api/invoices/status/route.ts`

**Cách thức hoạt động**:

1. Với mỗi invoice có status = 'pending', bắt đầu polling
2. Mỗi 3 giây, gọi API `GET /api/invoices/status?job_id={job_id}`
3. Backend gọi LlamaParse `GET /api/v1/parsing/job/{job_id}` để check status
4. Các trạng thái có thể nhận được:
   - `PENDING`: Đang parse → tiếp tục poll
   - `SUCCESS`: Parse xong → chuyển sang Bước 3.3
   - `ERROR/CANCELLED`: Có lỗi → đánh dấu failed
5. Khi nhận status = SUCCESS:
   - Update UI: status → 'success'
   - Trigger automatic reconciliation

**Mục đích**: Theo dõi tiến trình parse PDF và tự động chuyển sang bước đối chiếu khi hoàn thành

---

#### Bước 3.3: Reconciliation - Đối chiếu Invoice với Contract

**File liên quan**: `InvoiceUpload.tsx`, `api/invoices/reconcile/route.ts`

Đây là bước quan trọng nhất, gồm nhiều bước con:

##### **3.3.1: Lấy nội dung Invoice đã được parse**

- Gọi LlamaParse API `GET /api/v1/parsing/job/{job_id}/result/markdown`
- Nhận về invoice content dưới dạng markdown
- Markdown này chứa toàn bộ thông tin: items, prices, quantities, dates, company names...

##### **3.3.2: Trích xuất tên công ty từ Invoice**

- Sử dụng OpenAI o3-mini với prompt:
  - Input: Invoice markdown
  - Task: "Extract ONLY the company name"
- Nhận về tên công ty (VD: "Acme Corporation")
- Tên này sẽ dùng để tìm contract tương ứng

##### **3.3.3: Tìm Contract khớp với công ty**

- Gọi LlamaIndex Retriever API `POST /api/v1/retrievers/retrieve`
- Payload gồm:
  - `query`: Tên công ty vừa extract
  - `pipeline_id`: index_id của contract pipeline
  - `mode`: "full" (tìm kiếm toàn bộ)
- LlamaIndex thực hiện:
  - Convert query thành vector embedding
  - So sánh với vectors của tất cả contracts trong database
  - Trả về contract có độ tương đồng cao nhất
- Nhận về `document_id` của contract match

**Cơ chế**: Vector similarity search - tìm document có nội dung gần giống nhất với query

##### **3.3.4: Lấy toàn bộ nội dung Contract**

- Gọi API `GET /api/v1/pipelines/{index_id}/documents/{document_id}`
- Nhận về full text của contract
- Text này chứa terms, pricing, item descriptions, quantities...

##### **3.3.5: So sánh Invoice vs Contract bằng LLM**

- Sử dụng OpenAI o3-mini với prompt phức tạp:

  **Input gồm**:
  - Contract full text
  - Invoice markdown

  **Task yêu cầu LLM**:
  - So sánh line items: tên sản phẩm/dịch vụ có khớp không?
  - Kiểm tra giá (price): giá trong invoice có đúng với contract không?
  - Kiểm tra số lượng (quantities): số lượng có match không?
  - Xác định overall status: success hoặc failure

  **Output yêu cầu** (JSON format):

  ```
  {
    "status": "success" hoặc "failure",
    "total_due": số tiền tổng (nếu success),
    "due_date": ngày hết hạn (format YYYY-MM-DD),
    "errors": [array các lỗi cụ thể] (nếu failure)
  }
  ```

**Logic so sánh**:

- SUCCESS: Tất cả items khớp, giá đúng, số lượng chính xác
- FAILURE: Có bất kỳ sự không khớp nào → list ra trong errors array

##### **3.3.6: Tạo tên hiển thị cho Invoice**

- Sử dụng OpenAI với prompt:
  - Input: Contract text
  - Task: Tạo tên ngắn gọn dạng "Invoice {ID} {Company Name}"
  - VD: "Invoice INV-2024-001 Acme Corp"
- Thêm `friendlyName` vào kết quả

##### **3.3.7: Trả về kết quả hoàn chỉnh**

Kết quả cuối cùng gồm:

```
{
  status: "success"/"failure",
  total_due: 1234.56,
  due_date: "2026-02-15",
  errors: ["Error 1", "Error 2"] (nếu có),
  contractId: "abc123",
  markdown: "# Invoice content...",
  friendlyName: "Invoice INV-001 Acme"
}
```

**Mục đích**: Tự động phát hiện sai sót trong invoice so với contract, tiết kiệm thời gian kiểm tra thủ công

---

### **PHẦN 4: HIỂN THỊ KẾT QUẢ**

#### Bước 4.1: Lưu kết quả vào Context

**File liên quan**: `InvoicesContext.tsx`

**Cách thức hoạt động**:

1. Sau khi reconciliation hoàn tất, gọi `addReconciledInvoice(contractId, data)`
2. Context lưu trữ theo cấu trúc:
   ```
   {
     "contract_id_1": [invoice1, invoice2, ...],
     "contract_id_2": [invoice3, invoice4, ...],
     ...
   }
   ```
3. Mỗi contract có thể có nhiều invoices được đối chiếu

**Mục đích**: Quản lý state tập trung, group invoices theo contract

---

#### Bước 4.2: Render UI

**File liên quan**: `ContractsList.tsx`, `ReconciledInvoicesList.tsx`

**Cách thức hiển thị**:

1. **Danh sách Contracts**:
   - Hiển thị mỗi contract với friendly name
   - Button expand để xem nội dung contract markdown
   - Dưới mỗi contract: danh sách invoices đã reconcile

2. **Danh sách Invoices** (cho mỗi contract):
   - **Sort theo due_date**: Invoice sắp đến hạn hiển thị trước
   - **Thông tin hiển thị**:
     - Friendly name (VD: "Invoice INV-001 Acme")
     - Due date
     - Total amount (nếu success)
     - Status indicator:
       - 🟢 (màu xanh): Success - invoice hợp lệ
       - 🔴 (màu đỏ): Failure - có lỗi
3. **Interactive features**:
   - Click để expand/collapse invoice markdown
   - Nếu status = failure:
     - Button expand để xem danh sách errors
     - Mỗi error được list rõ ràng
   - Hiển thị invoice content dạng markdown formatted

**Mục đích**: Cung cấp UI trực quan, dễ kiểm tra kết quả đối chiếu

---

## Luồng dữ liệu tổng thể

```
1. USER ACTIONS
   ↓
   Login → Initialize Index
   ↓
   Upload Contracts → Parse & Embed → Store in Vector DB
   ↓
   Upload Invoices → Parse to Markdown
   ↓
   Auto-polling until parse complete
   ↓

2. RECONCILIATION FLOW
   ↓
   Extract Company Name (LLM)
   ↓
   Vector Search for matching Contract
   ↓
   Retrieve full Contract text
   ↓
   LLM Compare: Invoice vs Contract
   ↓
   Generate friendly name
   ↓
   Return result: {status, errors, total, date}
   ↓

3. DISPLAY
   ↓
   Save to Context (grouped by contract)
   ↓
   Render UI with status indicators
   ↓
   User reviews results
```

---

## Tính năng polling tự động

### Contracts Polling

- **Tần suất**: Mỗi 5 giây
- **Mục đích**:
  - Cập nhật danh sách contracts mới upload
  - Tự động đặt tên cho contracts chưa có friendly name
  - Refresh danh sách invoices reconciled

### Invoices Status Polling

- **Tần suất**: Mỗi 3 giây
- **Mục đích**:
  - Check trạng thái parse của LlamaParse
  - Tự động trigger reconciliation khi parse xong
  - Tránh user phải refresh thủ công

### Anti-duplicate mechanism

- Sử dụng `reconciliationStartedRef` để track invoices đã bắt đầu reconcile
- Tránh gọi reconciliation nhiều lần cho cùng 1 invoice

---

## Xử lý lỗi

### Các trường hợp lỗi thường gặp:

1. **API Key invalid**: Redirect về login
2. **Parse failed**: Hiển thị error status cho invoice
3. **No matching contract found**: Trả về error 404
4. **LLM reconciliation fails**: Vẫn trả về result nhưng có thể thiếu data
5. **Network errors**: Catch và hiển thị error message

---

## Ưu điểm của kiến trúc

### 1. Tự động hóa hoàn toàn

- Không cần user thao tác gì sau khi upload
- Auto-parse, auto-match, auto-reconcile

### 2. Sử dụng AI thông minh

- Vector search để match contract chính xác
- LLM để hiểu ngữ nghĩa, không chỉ so sánh text thô
- Có thể detect lỗi phức tạp mà rule-based system khó phát hiện

### 3. Scalable

- Cloud-based parsing và vector search
- Có thể xử lý nhiều invoices/contracts đồng thời
- Polling pattern không block UI

### 4. User-friendly

- Real-time status updates
- Clear error messages
- Collapsible sections để tránh quá tải thông tin

---

## Hạn chế và cải tiến có thể

### Hạn chế hiện tại:

1. **Lưu trữ localStorage**: Chỉ phù hợp demo, production cần database
2. **Polling overhead**: Nhiều requests liên tục đến API
3. **No caching**: Mỗi lần refresh phải fetch lại từ đầu
4. **Single LLM model**: Không có fallback nếu OpenAI down

### Cải tiến đề xuất:

1. **WebSocket/Server-Sent Events**: Thay polling bằng push notifications
2. **Database backend**: PostgreSQL + Redis cache
3. **Batch processing**: Xử lý nhiều invoices cùng lúc
4. **Multiple LLM providers**: Fallback giữa OpenAI, Anthropic, etc.
5. **Audit trail**: Log tất cả reconciliation results để review sau
6. **Email notifications**: Alert khi có invoice failed
7. **Advanced filtering**: Filter by date range, status, amount

---

## Kết luận

Hệ thống Invoice Reconciler là một ví dụ điển hình về ứng dụng AI trong business automation:

- **Input**: PDF files (contracts + invoices)
- **Process**: AI parsing, vector search, LLM analysis
- **Output**: Structured validation results

Quy trình hoàn toàn tự động, giảm thiểu human error, tăng tốc độ xử lý hóa đơn từ hàng giờ xuống còn vài phút.
