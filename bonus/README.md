# Bài Tập Cộng Điểm

## 1. Demo tương tác Agent bằng Vite

```bash
cd bonus/stage5-agent-demo
npm install
npm run dev
```

Mở `http://localhost:5173` để demo luồng Stage 4 hoặc Stage 5. Giao diện có timeline trace, trạng thái từng agent, và bảng so sánh latency.

## 2. Đo latency Stage 5

Chạy full hệ thống:

```bash
./start_all.sh
```

Ở terminal khác:

```bash
uv run python bonus/benchmark_stage5_latency.py --runs 1
```

Kết quả `average=...s` là tổng thời gian trả lời một câu hỏi.

## 3. Phương án giảm latency

Bật chế độ tối ưu ở Law Agent:

```bash
LOW_LATENCY_MODE=1 python -m law_agent
```

Chế độ này giảm số lần gọi LLM trong Law Agent bằng cách:

- Dùng keyword routing thay cho một LLM call ở node `check_routing`.
- Ghép trực tiếp kết quả chuyên gia ở node `aggregate` thay cho một LLM call tổng hợp.

Sau khi restart Law Agent với `LOW_LATENCY_MODE=1`, chạy lại benchmark:

```bash
uv run python bonus/benchmark_stage5_latency.py --runs 1
```

Điền hai số baseline và optimized vào Vite demo để show thời gian xử lý đã giảm.

## Kết quả đo thử

Cùng một câu hỏi benchmark:

```text
Baseline:  105.39s
Optimized:  74.94s
Reduced:    30.45s (~28.9%)
```
