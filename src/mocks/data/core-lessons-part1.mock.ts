export interface CoreLessonContent {
  title: string;
  videoUrl: string;
  durationMinutes: number;
  contentMarkdown: string;
}

export const CORE_LESSONS_PART_1: Record<string, CoreLessonContent> = {
  'les-02-1-1': {
    title: 'Bài 1: Tư duy lập trình và cách phân rã một bài toán',
    videoUrl: 'https://www.youtube.com/embed/kLZgQWjnUz0',
    durationMinutes: 25,
    contentMarkdown: `# Tư duy lập trình và cách phân rã một bài toán

## 1. Mục tiêu bài học

Sau khi hoàn thành bài học này, bạn sẽ có thể:
- Đọc hiểu một đề bài lập trình có cấu trúc và tách biệt rõ **Đầu vào (Input)**, **Đầu ra (Output)** và **Ràng buộc (Constraints)**.
- Áp dụng kỹ thuật **chia để trị (Decomposition)** để bẻ nhỏ bài toán lớn thành các bước thực hiện độc lập.
- Biểu diễn thuật toán bằng **mã giả (Pseudocode)** trước khi viết mã nguồn thực tế.
- Tự kiểm tra lời giải với các **trường hợp biên (Edge cases)** phổ biến.

---

## 2. Mở đầu có ngữ cảnh

Rất nhiều người mới học lập trình thường gặp chung một cảm giác: khi đọc thuộc cú pháp \`if\`, \`for\`, hay khai báo biến thì thấy khá dễ, nhưng khi đứng trước một bài tập mới lại không biết bắt đầu gõ dòng code đầu tiên từ đâu.

Nguyên nhân không nằm ở việc bạn thiếu nhớ cú pháp, mà ở việc bạn đang **nhảy thẳng vào viết code trước khi hiểu bài toán**. Giống như xây một ngôi nhà mà chưa có bản vẽ, việc viết code ngay lập tức dễ dẫn đến logic rối rắm, sửa chỗ này lại hỏng chỗ khác.

> **Nguyên tắc vàng:** Máy tính chỉ làm chính xác những gì bạn mô tả từng bước. Nếu chính bạn chưa diễn đạt được cách giải bằng tiếng Việt rõ ràng, bạn chưa sẵn sàng để viết code.

---

## 3. Quy trình 4 bước giải quyết bài toán (IPOC)

Mọi bài toán lập trình đều có thể tiếp cận theo 4 bước chuẩn:

| Bước | Tên gọi | Câu hỏi cần trả lời | Ví dụ với bài "Tính điểm trung bình lớp" |
| :--- | :--- | :--- | :--- |
| 1 | **Input** | Dữ liệu đầu vào gồm gì? Kiểu dữ liệu nào? | Danh sách \`N\` điểm số từ \`0\` đến \`10\` |
| 2 | **Constraints** | Giới hạn kích thước và giá trị biên? | \`0 <= N <= 1000\`; nếu \`N = 0\` xử lý sao? |
| 3 | **Process** | Các bước biến đổi Input thành Output? | Cộng tổng các điểm hợp lệ, sau đó chia cho \`N\` |
| 4 | **Output** | Kết quả cần in ra theo định dạng nào? | Số thực làm tròn 2 chữ số thập phân |

### Kỹ thuật phân rã (Decomposition)

Khi gặp bài toán lớn như *"Xây dựng chức năng thống kê bài tập đã giải của học viên"*, đừng cố giải quyết tất cả trong một hàm duy nhất. Hãy tách thành các bài toán con:
1. Lọc ra các bài nộp có trạng thái \`Accepted\`.
2. Loại bỏ các bài nộp trùng lặp cùng một mã bài tập.
3. Đếm số lượng theo từng mức độ (\`Easy\`, \`Medium\`, \`Hard\`).
4. Quy đổi thành điểm tổng theo công thức \`Easy * 10 + Medium * 20 + Hard * 30\`.

---

## 4. Ví dụ trực quan & Mã giả (Pseudocode)

**Đề bài:** Cho một dãy gồm \`N\` số nguyên. Hãy tìm giá trị lớn nhất trong dãy. Nếu dãy rỗng, thông báo không có dữ liệu.

Trước khi chọn ngôn ngữ C#, Python hay C++, hãy viết **mã giả**:

\`\`\`text
HÀM TimGiaTriLonNhat(danhSach):
    NẾU danhSach.doDai == 0 THÌ
        TRẢ VỀ "Danh sách rỗng"
    KẾT THÚC NẾU

    maxVal <- danhSach[0]
    VỚI MỖI phần tử x TRONG danhSach TỪ vị trí 1 ĐẾN hết:
        NẾU x > maxVal THÌ
            maxVal <- x
        KẾT THÚC NẾU
    KẾT THÚC VÒNG LẶP

    TRẢ VỀ maxVal
\`\`\`

Chuyển từ mã giả trên sang C# trở nên cực kỳ tự nhiên:

\`\`\`csharp
using System;

public class Program
{
    public static void Main()
    {
        int[] scores = { 7, 9, 4, 10, 6 };
        if (scores.Length == 0)
        {
            Console.WriteLine("Danh sách rỗng");
            return;
        }

        int maxVal = scores[0];
        for (int i = 1; i < scores.Length; i++)
        {
            if (scores[i] > maxVal)
            {
                maxVal = scores[i];
            }
        }
        Console.WriteLine($"Giá trị lớn nhất: {maxVal}");
    }
}
\`\`\`

**Output dự kiến:**
\`\`\`text
Giá trị lớn nhất: 10
\`\`\`

---

## 5. Thực hành từng bước

Hãy tự giải bài toán sau trên giấy hoặc trình soạn thảo trước khi viết code:
- **Yêu cầu:** Cho một số nguyên dương \`n\`, đếm xem từ \`1\` đến \`n\` có bao nhiêu số chia hết cho \`3\` hoặc \`5\`.
- **Bước 1:** Xác định Input (\`n >= 1\`) và Output (một số nguyên là số lượng đếm được).
- **Bước 2:** Viết mã giả dùng vòng lặp \`i\` từ \`1\` đến \`n\` và biến đếm \`count = 0\`.
- **Bước 3:** Tự chạy nháp bằng tay với \`n = 10\` (các số thỏa mãn là \`3, 5, 6, 9, 10\` → kết quả là \`5\`).

---

## 6. Lỗi thường gặp

1. **Quên trường hợp biên (Edge cases):** Khởi tạo \`maxVal = 0\` thay vì \`scores[0]\`. Khi dãy toàn số âm như \`{-5, -2, -9}\`, kết quả sẽ sai thành \`0\`.
2. **Đặt tên biến vô nghĩa:** Dùng \`a, b, c, x1, x2\` cho mọi biến khiến chính bạn đọc lại sau 10 phút không hiểu biến đó đại diện cho gì.
3. **Không kiểm tra điều kiện rỗng / chia cho 0:** Khi danh sách đầu vào có 0 phần tử, phép chia trung bình \`sum / count\` sẽ gây lỗi \`DivideByZeroException\`.

---

## 7. Kiến thức cần ghi nhớ

- Luôn đọc kỹ **Input / Output / Constraints** trước khi gõ phím.
- Chia bài toán lớn thành các bước nhỏ, mỗi bước giải quyết một việc duy nhất.
- Viết mã giả và chạy thử bằng tay với ít nhất 2 bộ test: **test thông thường** và **test biên**.

---

## 8. Câu hỏi tự kiểm tra

1. Trong bài toán tìm giá trị lớn nhất của một mảng có thể chứa số âm, nên khởi tạo biến \`maxVal\` bằng giá trị nào? *(Gợi ý: \`arr[0]\` sau khi đã kiểm tra mảng không rỗng).*
2. Vì sao cần kiểm tra Constraints (ràng buộc kích thước \`N\`) trước khi chọn thuật toán? *(Gợi ý: để biết thuật toán \`O(N^2)\` có bị quá thời gian cho phép hay không).*
3. Bước nào giúp chuyển đổi ý tưởng tiếng Việt sang logic lập trình độc lập với ngôn ngữ? *(Gợi ý: Viết mã giả / Pseudocode).*

---

## 9. Tài liệu tham khảo

- [Microsoft Learn – C# Fundamentals](https://learn.microsoft.com/vi-vn/dotnet/csharp/)
- [freeCodeCamp – Problem Solving & Programming Logic](https://www.freecodecamp.org/learn/)
`,
  },

  'les-01-1-1': {
    title: 'Bài 1: Biến, kiểu dữ liệu và phép toán trong C#',
    videoUrl: 'https://www.youtube.com/embed/GhQdlIFylQ8',
    durationMinutes: 28,
    contentMarkdown: `# Biến, kiểu dữ liệu và phép toán trong C#

## 1. Mục tiêu bài học

Sau bài học này, bạn sẽ nắm vững:
- Khái niệm **biến (Variable)** và **hằng số (Constant)** trong bộ nhớ máy tính.
- Cách chọn đúng kiểu dữ liệu trong C#: \`int\`, \`long\`, \`double\`, \`decimal\`, \`bool\`, \`char\`, \`string\`.
- Sự khác biệt giữa **chia số nguyên** và **chia số thực**, cũng như cách ép kiểu an toàn.

---

## 2. Mở đầu có ngữ cảnh

Trong ứng dụng học lập trình CodeLearn, mỗi học viên đều có họ tên, điểm tích lũy, tỷ lệ hoàn thành khóa học (ví dụ \`85.5%\`) và trạng thái tài khoản đang hoạt động hay bị khóa. Để máy tính lưu trữ và tính toán được những thông tin khác nhau này, ngôn ngữ lập trình cung cấp các **kiểu dữ liệu (Data Types)**.

C# là ngôn ngữ **kiểu tĩnh (Statically Typed)**, nghĩa là mỗi biến khi khai báo phải có kiểu dữ liệu rõ ràng ngay từ thời điểm biên dịch. Điều này giúp phát hiện sớm lỗi sai kiểu trước khi chương trình chạy.

---

## 3. Các kiểu dữ liệu phổ biến trong C#

| Kiểu dữ liệu | Kích thước | Phạm vi / Mô tả | Ví dụ sử dụng |
| :--- | :--- | :--- | :--- |
| \`int\` | 32-bit | Số nguyên từ ~ -2.1 tỷ đến +2.1 tỷ | \`int solvedCount = 24;\` |
| \`long\` | 64-bit | Số nguyên rất lớn (dùng khi tính tổng > 2 tỷ) | \`long totalViews = 5_000_000_000L;\` |
| \`double\` | 64-bit | Số thực dấu phẩy động (tính khoa học, tỷ lệ) | \`double passRate = 78.5;\` |
| \`decimal\` | 128-bit | Số thực chính xác cao (tiền tệ, tài chính) | \`decimal price = 199000m;\` |
| \`bool\` | 1 byte | Giá trị đúng/sai (\`true\` hoặc \`false\`) | \`bool isVerified = true;\` |
| \`string\` | Tham chiếu | Chuỗi ký tự văn bản | \`string name = "Minh";\` |

> **Mẹo thực hành:** Khi giải bài tập thuật toán có phép nhân hai số \`int\` lên tới \`10^9\`, kết quả có thể đạt \`10^18\` và gây tràn số \`int\`. Hãy ép sang \`long\` trước khi nhân: \`(long)a * b\`.

---

## 4. Code minh họa và giải thích

Đoạn chương trình dưới đây minh họa cách khai báo biến, sử dụng hằng số và tính tỷ lệ phần trăm bài nộp \`Accepted\`:

\`\`\`csharp
using System;

public class Program
{
    public static void Main()
    {
        const int EASY_POINTS = 10;
        string learnerName = "Nguyễn Thế Minh";
        int easySolved = 7;
        int totalSubmissions = 10;
        int acceptedSubmissions = 7;

        // Ép kiểu (double) để không bị phép chia nguyên 7 / 10 = 0
        double acceptedRate = (double)acceptedSubmissions / totalSubmissions * 100;
        int totalScore = easySolved * EASY_POINTS;

        Console.WriteLine($"Học viên: {learnerName}");
        Console.WriteLine($"Tổng điểm: {totalScore}");
        Console.WriteLine($"Tỷ lệ Accepted: {acceptedRate:F1}%");
    }
}
\`\`\`

**Output dự kiến:**
\`\`\`text
Học viên: Nguyễn Thế Minh
Tổng điểm: 70
Tỷ lệ Accepted: 70.0%
\`\`\`

---

## 5. Lỗi thường gặp

1. **Lỗi chia số nguyên (Integer Division):** Viết \`7 / 10\` trong C# sẽ trả về \`0\` thay vì \`0.7\`. Luôn ép ít nhất một toán hạng sang \`double\`: \`(double)7 / 10\`.
2. **Tràn số nguyên (Integer Overflow):** Cộng hoặc nhân các số lớn hơn \`2,147,483,647\` bằng kiểu \`int\` sẽ cho ra số âm bất ngờ. Giải pháp: dùng \`long\`.
3. **Nhầm lẫn \`=\` và \`==\`:** Dấu \`=\` là phép gán giá trị, còn \`==\` là phép so sánh bằng.

---

## 6. Thực hành từng bước

1. Khai báo 2 biến \`int width = 15\` và \`int height = 8\`.
2. Tính diện tích \`area\` và chu vi \`perimeter\` hình chữ nhật.
3. In kết quả ra màn hình bằng chuỗi nội suy \`$"..."\`.

---

## 7. Kiến thức cần ghi nhớ

- Chọn kiểu dữ liệu nhỏ nhất đủ dùng nhưng **an toàn với giới hạn bài toán** (\`long\` cho tổng lớn).
- Dùng \`const\` cho các giá trị cố định như hệ số điểm \`EASY_POINTS\`.
- Chú ý ép kiểu sang \`double\` khi cần kết quả chia thập phân.

---

## 8. Tài liệu tham khảo

- [Microsoft Learn – C# Built-in Types](https://learn.microsoft.com/vi-vn/dotnet/csharp/language-reference/builtin-types/built-in-types)
`,
  },

  'les-01-2-1': {
    title: 'Bài 1: Câu lệnh điều kiện và vòng lặp',
    videoUrl: 'https://www.youtube.com/embed/GhQdlIFylQ8?start=3900',
    durationMinutes: 30,
    contentMarkdown: `# Câu lệnh điều kiện và vòng lặp

## 1. Mục tiêu bài học

- Sử dụng thành thạo \`if / else if / else\` và \`switch\` để rẽ nhánh logic.
- Hiểu rõ khi nào nên dùng \`for\`, \`while\`, \`do-while\` và \`foreach\`.
- Sử dụng \`break\` và \`continue\` đúng ngữ cảnh để kiểm soát vòng lặp sạch sẽ.

---

## 2. Mở đầu có ngữ cảnh

Một chương trình thực tế hiếm khi chạy tuần tự từ trên xuống dưới mà không rẽ nhánh. Khi học viên nộp bài trên CodeLearn, hệ thống phải kiểm tra: nếu mọi test đều khớp thì trả về \`Accepted\`, nếu quá thời gian thì báo \`Time Limit Exceeded\`, ngược lại báo \`Wrong Answer\`. Tương tự, để chấm qua 20 test case, hệ thống cần **lặp** qua từng test một.

---

## 3. Cấu trúc rẽ nhánh và vòng lặp

### So sánh các loại vòng lặp

| Vòng lặp | Khi nào sử dụng? | Ví dụ |
| :--- | :--- | :--- |
| \`for\` | Biết trước số lần lặp hoặc cần chỉ số \`i\` | Duyệt mảng từ \`0\` đến \`n - 1\` |
| \`while\` | Chưa biết trước số lần lặp, lặp theo điều kiện | Đọc dữ liệu đến khi gặp số \`0\` |
| \`foreach\` | Duyệt toàn bộ phần tử của mảng/danh sách chỉ để đọc | Tính tổng danh sách điểm |

---

## 4. Code minh họa

\`\`\`csharp
using System;

public class Program
{
    public static void Main()
    {
        int[] nums = { 3, -2, 8, 11, 0, 5 };
        int positiveEvenSum = 0;

        foreach (int n in nums)
        {
            if (n <= 0) continue; // Bỏ qua số không dương
            if (n % 2 == 0)
            {
                positiveEvenSum += n;
            }
        }

        string rank = positiveEvenSum >= 10 ? "Đạt chuẩn" : "Cần luyện thêm";
        Console.WriteLine($"Tổng số chẵn dương: {positiveEvenSum} ({rank})");
    }
}
\`\`\`

**Output dự kiến:**
\`\`\`text
Tổng số chẵn dương: 8 (Cần luyện thêm)
\`\`\`

---

## 5. Lỗi thường gặp

1. **Vòng lặp vô hạn (Infinite Loop):** Quên cập nhật biến điều kiện trong \`while\`, khiến chương trình chạy mãi và bị hệ thống chấm báo \`Time Limit Exceeded\`.
2. **Lỗi lệch 1 đơn vị (Off-by-one):** Viết \`i <= arr.Length\` thay vì \`i < arr.Length\`, gây lỗi \`IndexOutOfRangeException\`.
3. **Dư dấu chấm phẩy sau \`if\` hoặc \`for\`:** Viết \`if (x > 0); { ... }\` khiến khối lệnh bên trong luôn chạy bất kể điều kiện.

---

## 6. Kiến thức cần ghi nhớ

- Dùng \`if / else if\` cho điều kiện khoảng giá trị; dùng \`switch\` cho các giá trị rời rạc rõ ràng.
- Luôn kiểm tra điều kiện dừng của vòng lặp để tránh lặp vô tận.
- Ưu tiên \`foreach\` khi không cần sửa đổi chỉ số mảng.
`,
  },

  'les-01-3-1': {
    title: 'Bài 1: Hàm, tham số và giá trị trả về',
    videoUrl: 'https://www.youtube.com/embed/GhQdlIFylQ8?start=6120',
    durationMinutes: 26,
    contentMarkdown: `# Hàm, tham số và giá trị trả về

## 1. Mục tiêu bài học

- Hiểu ý nghĩa của việc tách mã nguồn thành các **hàm / phương thức (Methods)**.
- Phân biệt hàm có giá trị trả về và hàm \`void\`.
- Nắm vững cách truyền tham số theo **tham trị** và **tham chiếu (\`ref\`, \`out\`)** trong C#.

---

## 2. Mở đầu có ngữ cảnh

Hãy tưởng tượng bạn cần kiểm tra số nguyên tố ở 5 vị trí khác nhau trong cùng một chương trình. Nếu sao chép đoạn vòng lặp kiểm tra 5 lần, mã nguồn sẽ vừa dài vừa khó sửa khi phát hiện sai sót. Hàm ra đời để giải quyết đúng bài toán đó: **viết một lần, đặt tên rõ ràng, gọi lại ở nhiều nơi**.

---

## 3. Cấu trúc một phương thức chuẩn

\`\`\`csharp
public static bool IsPrime(int n)
{
    if (n < 2) return false;
    for (int i = 2; (long)i * i <= n; i++)
    {
        if (n % i == 0) return false;
    }
    return true;
}
\`\`\`

### Phân tích từng thành phần
- \`bool\`: Kiểu dữ liệu trả về. Nếu hàm chỉ in ra màn hình mà không trả kết quả, dùng \`void\`.
- \`IsPrime\`: Tên hàm theo quy tắc PascalCase trong C#, bắt đầu bằng động từ hoặc cụm từ mang nghĩa đúng/sai.
- \`int n\`: Tham số đầu vào (Parameter).
- \`return\`: Kết thúc hàm ngay lập tức và trả kết quả về nơi gọi.

---

## 4. Lỗi thường gặp

1. **Hàm làm quá nhiều việc:** Một hàm vừa đọc input, vừa tính toán, vừa in kết quả sẽ rất khó kiểm thử đơn vị (Unit Test).
2. **Thiếu nhánh \`return\`:** Nếu có \`if (...) return true;\` nhưng quên \`return false;\` ở cuối, trình biên dịch sẽ báo lỗi *not all code paths return a value*.
3. **Nhầm lẫn tham trị:** Thay đổi biến \`int x\` bên trong hàm thông thường không làm thay đổi biến gốc bên ngoài.

---

## 5. Kiến thức cần ghi nhớ

- Mỗi hàm nên đảm nhiệm **một trách nhiệm duy nhất (Single Responsibility)**.
- Đặt tên hàm phản ánh đúng hành động hoặc câu hỏi mà nó trả lời.
- Dùng \`return\` sớm (Early Return) để giảm lồng ghép \`if/else\` sâu.
`,
  },

  'les-03-1-1': {
    title: 'Bài 1: Mảng và xử lý danh sách',
    videoUrl: 'https://www.youtube.com/embed/kLZgQWjnUz0?start=4200',
    durationMinutes: 32,
    contentMarkdown: `# Mảng và xử lý danh sách

## 1. Mục tiêu bài học

- Hiểu cách **Mảng (Array)** lưu trữ phần tử liên tiếp trong bộ nhớ và lý do truy cập theo chỉ số đạt \`O(1)\`.
- Phân biệt mảng tĩnh (\`T[]\`) và danh sách động (\`List<T>\`).
- Áp dụng kỹ thuật **hai con trỏ (Two Pointers)** và **mảng cộng dồn (Prefix Sum)** cơ bản.

---

## 2. Giải thích khái niệm

Mảng là cấu trúc dữ liệu cơ bản nhất chứa nhiều phần tử có **cùng kiểu dữ liệu**, nằm kế tiếp nhau trên RAM. Vì các ô nhớ nằm liền kề, máy tính tính được địa chỉ phần tử thứ \`i\` chỉ bằng một phép nhân và cộng, nên thời gian truy cập \`arr[i]\` là hằng số \`O(1)\`.

| Đặc điểm | Mảng tĩnh (\`int[]\`) | Danh sách động (\`List<int>\`) |
| :--- | :--- | :--- |
| Kích thước | Cố định khi khởi tạo | Tự động mở rộng khi \`Add()\` |
| Truy cập \`[i]\` | \`O(1)\` | \`O(1)\` |
| Thêm vào cuối | Không hỗ trợ trực tiếp | \`O(1)\` trung bình |
| Chèn/xóa giữa | Tốn \`O(n)\` dịch chuyển | Tốn \`O(n)\` dịch chuyển |

---

## 3. Code minh họa: Đảo ngược mảng tại chỗ bằng Hai con trỏ

\`\`\`csharp
using System;

public class Program
{
    public static void ReverseArray(int[] arr)
    {
        int left = 0;
        int right = arr.Length - 1;
        while (left < right)
        {
            (arr[left], arr[right]) = (arr[right], arr[left]);
            left++;
            right--;
        }
    }

    public static void Main()
    {
        int[] data = { 10, 20, 30, 40, 50 };
        ReverseArray(data);
        Console.WriteLine(string.Join(", ", data));
    }
}
\`\`\`

**Output dự kiến:**
\`\`\`text
50, 40, 30, 20, 10
\`\`\`

---

## 4. Lỗi thường gặp

1. **Truy cập ngoài biên (\`IndexOutOfRangeException\`):** Chỉ số hợp lệ của mảng có \`n\` phần tử luôn là \`0\` đến \`n - 1\`.
2. **Xóa phần tử khi đang duyệt \`foreach\`:** Trong C#, thay đổi kích thước \`List<T>\` bên trong \`foreach\` sẽ ném ngoại lệ \`InvalidOperationException\`.

---

## 5. Kiến thức cần ghi nhớ

- Truy cập theo chỉ số nhanh \`O(1)\`, nhưng chèn/xóa ở đầu hoặc giữa mảng chậm \`O(n)\`.
- Kỹ thuật hai con trỏ giúp giải quyết nhiều bài toán đảo mảng, đối xứng hoặc tìm cặp tổng với bộ nhớ phụ \`O(1)\`.
`,
  },

  'les-04-1-1': {
    title: 'Bài 1: Độ phức tạp thuật toán Big-O',
    videoUrl: 'https://www.youtube.com/embed/kLZgQWjnUz0?start=7200',
    durationMinutes: 35,
    contentMarkdown: `# Độ phức tạp thuật toán Big-O

## 1. Mục tiêu bài học

- Hiểu ý nghĩa của ký hiệu **Big-O** trong việc đánh giá tốc độ tăng trưởng thời gian và bộ nhớ.
- Nhận diện nhanh các độ phức tạp phổ biến: \`O(1)\`, \`O(log n)\`, \`O(n)\`, \`O(n log n)\`, \`O(n^2)\`.
- Ước lượng giới hạn \`n\` để biết thuật toán có vượt \`1000ms\` (Time Limit Exceeded) hay không.

---

## 2. Mở đầu có ngữ cảnh

Khi viết một chương trình tìm kiếm trên danh sách 10 phần tử, cách nào cũng chạy dưới 1 mili-giây. Nhưng nếu danh sách có **1.000.000 người dùng**, một thuật toán \`O(n^2)\` cần khoảng \`10^12\` phép tính (mất vài chục phút), trong khi \`O(n log n)\` chỉ mất chưa tới 1 giây. Big-O giúp bạn **dự đoán trước hiệu năng** ngay trên giấy trước khi nộp bài.

---

## 3. Bảng so sánh các mức Big-O

| Ký hiệu | Tên gọi | Giới hạn \`n\` an toàn (~1 giây) | Ví dụ điển hình |
| :--- | :--- | :--- | :--- |
| \`O(1)\` | Hằng số | Không giới hạn | Truy cập \`arr[i]\`, phép toán số học |
| \`O(log n)\` | Logarit | \`n <= 10^18\` | Tìm kiếm nhị phân (Binary Search) |
| \`O(n)\` | Tuyến tính | \`n <= 10^7\` | Duyệt mảng 1 vòng lặp |
| \`O(n log n)\` | Tuyến tính log | \`n <= 10^6\` | MergeSort, QuickSort, \`Array.Sort\` |
| \`O(n^2)\` | Bình phương | \`n <= 5.000\` | Hai vòng lặp lồng nhau |

---

## 4. Code minh họa: So sánh tìm cặp tổng \`O(n^2)\` vs \`O(n)\`

\`\`\`csharp
using System;
using System.Collections.Generic;

public class Solution
{
    // Cách tối ưu O(n) thời gian, O(n) bộ nhớ bằng HashSet
    public static bool HasPairWithSum(int[] nums, int target)
    {
        var seen = new HashSet<int>();
        foreach (int x in nums)
        {
            if (seen.Contains(target - x)) return true;
            seen.Add(x);
        }
        return false;
    }
}
\`\`\`

---

## 5. Lỗi thường gặp

1. **Nhầm lẫn độ phức tạp của hàm thư viện:** Gọi \`list.Contains(x)\` bên trong vòng lặp \`for\` tưởng là \`O(n)\`, nhưng thực chất \`Contains\` trên \`List\` mất \`O(n)\` nên tổng là \`O(n^2)\`.
2. **Bỏ qua bộ nhớ phụ (Space Complexity):** Tạo mảng phụ kích thước \`10^8\` phần tử \`int\` sẽ ngốn ~400MB RAM và gây lỗi \`Memory Limit Exceeded\`.

---

## 6. Kiến thức cần ghi nhớ

- Big-O bỏ qua hằng số và giữ lại số hạng tăng nhanh nhất khi \`n -> vô cùng\`.
- Máy chấm thông thường xử lý được khoảng **10^7 đến 10^8 phép tính cơ bản mỗi giây**.
`,
  },
};
