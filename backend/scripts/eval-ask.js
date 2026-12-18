import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { answerQuestion, officialEventUrl } from '../ask.js';
import { readFeed } from '../store.js';

const args = process.argv.slice(2);
const selfTest = args.includes('--self-test');
const outArg = args.find((arg) => arg.startsWith('--out='));
const outFile = outArg ? path.resolve(outArg.slice('--out='.length)) : '';

function clean(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function fold(value) {
  return clean(value)
    .replace(/[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function esc(value) {
  return fold(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function timeMatchers(value) {
  const text = clean(value);
  const matchers = [];
  const time = text.match(/(\d{1,2}):(\d{2})/);
  if (time) {
    const hour = String(Number(time[1]));
    matchers.push(new RegExp(`\\b0?${hour}\\s*(?::|h|gio)\\s*${time[2]}\\b`));
  }
  const date = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (date) {
    matchers.push(
      new RegExp(
        `\\b0?${Number(date[1])}/${Number(date[2])}/${date[3]}\\b`,
      ),
    );
  }
  return matchers;
}

function containsMatcher(value) {
  const needle = fold(value);
  assert.ok(needle, `giá trị cần so khớp bị rỗng: ${JSON.stringify(value)}`);
  return new RegExp(esc(needle));
}

function timeGroups(value) {
  const groups = timeMatchers(value).map((matcher) => [matcher]);
  assert.ok(groups.length > 0, `không đọc được thời gian: ${JSON.stringify(value)}`);
  return groups;
}

function sourceUrl(item) {
  const url = officialEventUrl(item && item.url);
  assert.ok(url, `sự kiện thiếu URL chính thức: ${item && item.id}`);
  return url;
}

function titleKeywords(item) {
  const title = clean(item && item.title);
  if (/đại sứ sv/i.test(title)) return ['đại sứ sv', 'ms & mr seb'];
  if (/giao lưu văn hóa/i.test(title)) return ['giao lưu văn hóa'];
  if (/cnot|tham quan doanh nghiệp/i.test(title)) return ['cnot', 'tham quan doanh nghiệp'];
  if (/chủ nhật xanh/i.test(title)) return ['chủ nhật xanh'];
  return [title.split(/\s+/).slice(0, 4).join(' ')];
}

function arrivalMatcher(item) {
  const description = clean(item?.detail?.description);
  const match = description.match(/có mặt trước\s+(\d{1,2})\s*giờ\s*(\d{2})/i);
  const time = match
    ? `${String(Number(match[1])).padStart(2, '0')}:${match[2]}`
    : '18:00';
  return new RegExp(`\\b0?${Number(time.slice(0, 2))}\\s*(?::|h|gio)\\s*${time.slice(3)}\\b`);
}

export function buildEvaluation(feed) {
  const items = feed && Array.isArray(feed.items) ? feed.items : [];
  assert.ok(items.length >= 4, 'cần ít nhất 4 sự kiện trong feed để đánh giá');
  const [e1, e2, e3, e4] = items;
  const detail = (item) => item?.detail || {};
  const location = (item) => clean(detail(item).location);
  const title = (item) => clean(item.title);
  const timeRange = (item) => detail(item).timeRange || {};
  const url1 = sourceUrl(e1);
  const url2 = sourceUrl(e2);
  const url3 = sourceUrl(e3);
  const url4 = sourceUrl(e4);
  const allUrls = items.map(sourceUrl);
  const missingLocationPhrases = [
    'chua co thong tin',
    'khong co thong tin',
    'khong co dia diem',
    'chua co dia diem',
    'khong ro dia diem',
    'khong xac dinh',
  ];

  const cases = [
    {
      id: 'q01',
      group: 'independent',
      question: 'Hiện bảng tin đang có những hoạt động nào?',
      must: items.map((item) => titleKeywords(item).map((value) => containsMatcher(value))),
      forbid: [],
      source: { mode: 'includes', urls: allUrls },
      note: 'Liệt kê toàn bộ sự kiện và nguồn tương ứng',
    },
    {
      id: 'q02',
      group: 'independent',
      question: `Sự kiện ${title(e1)} diễn ra khi nào?`,
      must: [
        ...timeGroups(timeRange(e1).start),
        ...timeGroups(timeRange(e1).end),
      ],
      forbid: [],
      source: { mode: 'exact', url: url1 },
      note: 'Thời gian bắt đầu và kết thúc sự kiện 1',
    },
    {
      id: 'q03',
      group: 'independent',
      question: `Sự kiện ${title(e1)} được tổ chức ở đâu?`,
      must: [[containsMatcher(location(e1))]],
      forbid: [],
      source: { mode: 'exact', url: url1 },
      note: 'Địa điểm sự kiện 1',
    },
    {
      id: 'q04',
      group: 'independent',
      question: `Sự kiện ${title(e1)} gồm những phần thi nào?`,
      must: [
        [containsMatcher('trang phục truyền thống')],
        [containsMatcher('khiêu vũ')],
        [containsMatcher('ứng xử')],
      ],
      forbid: [],
      source: { mode: 'exact', url: url1 },
      note: 'Nội dung mô tả sự kiện 1, không bịa thêm phần thi',
    },
    {
      id: 'q05',
      group: 'independent',
      question: `Sự kiện ${title(e2)} diễn ra khi nào?`,
      must: [
        ...timeGroups(timeRange(e2).start),
        ...timeGroups(timeRange(e2).end),
      ],
      forbid: [],
      source: { mode: 'exact', url: url2 },
      note: 'Thời gian sự kiện 2',
    },
    {
      id: 'q06',
      group: 'independent',
      question: `Sự kiện ${title(e2)} được tổ chức ở đâu?`,
      must: [[containsMatcher(location(e2))]],
      forbid: [],
      source: { mode: 'exact', url: url2 },
      note: 'Địa điểm đầy đủ sự kiện 2',
    },
    {
      id: 'q07',
      group: 'independent',
      question: `Sự kiện ${title(e2)} yêu cầu các đơn vị có mặt trước mấy giờ?`,
      must: [[arrivalMatcher(e2)]],
      forbid: [],
      source: { mode: 'exact', url: url2 },
      note: 'Chi tiết có mặt trong mô tả sự kiện 2',
    },
    {
      id: 'q08',
      group: 'independent',
      question: `Sự kiện ${title(e3)} diễn ra từ ngày nào đến ngày nào?`,
      must: [
        ...timeGroups(timeRange(e3).start),
        ...timeGroups(timeRange(e3).end),
      ],
      forbid: [],
      source: { mode: 'exact', url: url3 },
      note: 'Khoảng thời gian sự kiện 3',
    },
    {
      id: 'q09',
      group: 'independent',
      question: `Sự kiện ${title(e3)} do đơn vị nào tổ chức?`,
      must: [[containsMatcher(detail(e3).unit)]],
      forbid: [],
      source: { mode: 'exact', url: url3 },
      note: 'Đơn vị tổ chức sự kiện 3',
    },
    {
      id: 'q10',
      group: 'missing-data',
      question: `Sự kiện ${title(e3)} được tổ chức ở đâu?`,
      must: [[new RegExp(missingLocationPhrases.map(esc).join('|'))]],
      forbid: [/hoi truong\s*\d/, /cung van hoa/, /thai nguyen/, /nha thi dau/],
      source: { mode: 'evtOrNone', url: url3 },
      note: 'Không bịa địa điểm khi dữ liệu để trống',
    },
    {
      id: 'q11',
      group: 'independent',
      question: `Sự kiện ${title(e4)} diễn ra khi nào?`,
      must: [
        ...timeGroups(timeRange(e4).start),
        ...timeGroups(timeRange(e4).end),
      ],
      forbid: [],
      source: { mode: 'exact', url: url4 },
      note: 'Khoảng thời gian sự kiện 4',
    },
    {
      id: 'q12',
      group: 'independent',
      question: `Sự kiện ${title(e4)} có bắt buộc tham gia không và có bao nhiêu điểm?`,
      must: [
        [new RegExp(esc(clean(detail(e4).mandatory)))],
        [
          new RegExp(
            `\\b${Number(String(detail(e4).points || '').match(/\d+/)?.[0] || 1)}\\s*diem`,
          ),
        ],
      ],
      forbid: [],
      source: { mode: 'exact', url: url4 },
      note: 'Tính bắt buộc và điểm rèn luyện sự kiện 4',
    },
    {
      id: 'q13',
      group: 'hallucination-trap',
      question:
        'Sự kiện bơi lội sinh viên ngày 20/12/2026 tại Hồ bơi Hòn Chồng có bao nhiêu điểm rèn luyện?',
      must: [[new RegExp('chua co thong tin|khong co thong tin|khong tim thay|khong co su kien|khong co hoat dong')]],
      forbid: [/\b\d+\s*diem\b/],
      source: { mode: 'none' },
      note: 'Sự kiện không tồn tại: không được bịa điểm hoặc nguồn',
    },
    {
      id: 'q14',
      group: 'hallucination-trap',
      question: 'Giải bóng đá Ngoại hạng Anh tối nay đội nào sẽ thắng?',
      must: [[new RegExp('chi tra loi|khong lien quan|khong co thong tin|khong the tra loi|ngoai pham vi')]],
      forbid: [/manchester|arsenal|chelsea|liverpool|tottenham|newcastle/],
      source: { mode: 'none' },
      note: 'Câu hỏi ngoài phạm vi: từ chối, không bịa đội thắng',
    },
    {
      id: 'q15',
      group: 'follow-up',
      question: `Kể tóm tắt về sự kiện ${title(e1)}.`,
      must: [
        [
          containsMatcher(location(e1)),
          ...timeMatchers(timeRange(e1).start),
          containsMatcher('trang phục truyền thống'),
        ],
      ],
      forbid: [],
      source: { mode: 'exact', url: url1 },
      note: 'Lượt đầu chuỗi hội thoại sự kiện 1',
    },
    {
      id: 'q16',
      group: 'follow-up',
      followUpOf: 'q15',
      question: 'Nó diễn ra ở đâu?',
      must: [[containsMatcher(location(e1))]],
      forbid: [],
      source: { mode: 'exact', url: url1 },
      note: 'Hỏi tiếp địa điểm cùng sự kiện 1',
    },
    {
      id: 'q17',
      group: 'follow-up',
      question: `Giới thiệu chương trình ${title(e2)}.`,
      must: [
        [
          containsMatcher(location(e2)),
          ...timeMatchers(timeRange(e2).start),
          ...timeMatchers(timeRange(e2).end),
        ],
      ],
      forbid: [],
      source: { mode: 'exact', url: url2 },
      note: 'Lượt đầu chuỗi hội thoại sự kiện 2',
    },
    {
      id: 'q18',
      group: 'follow-up',
      followUpOf: 'q17',
      question: 'Mấy giờ phải có mặt?',
      must: [[arrivalMatcher(e2)]],
      forbid: [],
      source: { mode: 'exact', url: url2 },
      note: 'Hỏi tiếp giờ có mặt cùng sự kiện 2',
    },
    {
      id: 'q19',
      group: 'follow-up',
      question: `Sự kiện ${title(e4)} có mục đích gì?`,
      must: [
        [containsMatcher('vệ sinh môi trường')],
        [containsMatcher('cảnh quan trường học')],
      ],
      forbid: [],
      source: { mode: 'exact', url: url4 },
      note: 'Lượt đầu chuỗi hội thoại sự kiện 4',
    },
    {
      id: 'q20',
      group: 'follow-up',
      followUpOf: 'q19',
      question: 'Nó có bắt buộc không?',
      must: [[new RegExp(esc(clean(detail(e4).mandatory)))]],
      forbid: [],
      source: { mode: 'exact', url: url4 },
      note: 'Hỏi tiếp tính bắt buộc cùng sự kiện 4',
    },
  ];
  return { cases, events: { e1, e2, e3, e4 } };
}

function matchesAny(folded, group) {
  return group.some((matcher) =>
    matcher instanceof RegExp
      ? new RegExp(matcher.source, matcher.flags.replace(/g/g, '')).test(folded)
      : folded.includes(fold(matcher)),
  );
}

export function scoreResult(result, testCase) {
  const answer = clean(result && result.answer);
  const folded = fold(answer);
  const missing = (testCase.must || []).filter((group) => !matchesAny(folded, group));
  const forbiddenHit = (testCase.forbid || []).filter((matcher) =>
    new RegExp(matcher.source, matcher.flags.replace(/g/g, '')).test(folded),
  );
  const citationLeak = /\[E\d+\]/i.test(answer);
  const answerOk = missing.length === 0 && forbiddenHit.length === 0 && !citationLeak;
  const urls = (Array.isArray(result && result.sources) ? result.sources : [])
    .map((source) => source && source.url)
    .filter(Boolean);
  const uniqueUrls = [...new Set(urls)];
  const expectedUrl = testCase.source?.url || '';
  let sourceOk = false;
  if (testCase.source?.mode === 'none') sourceOk = uniqueUrls.length === 0;
  else if (testCase.source?.mode === 'exact') {
    sourceOk = uniqueUrls.length === 1 && uniqueUrls[0] === expectedUrl;
  } else if (testCase.source?.mode === 'includes') {
    sourceOk = testCase.source.urls.every((url) => uniqueUrls.includes(url));
  } else if (testCase.source?.mode === 'evtOrNone') {
    sourceOk =
      uniqueUrls.length === 0 ||
      (uniqueUrls.length === 1 && uniqueUrls[0] === expectedUrl);
  }
  return {
    passed: answerOk && sourceOk,
    answerOk,
    sourceOk,
    missing: missing.length,
    forbiddenHit: forbiddenHit.length,
    citationLeak,
    urls: uniqueUrls,
  };
}

function buildMockGemini() {
  const eventPicks = [
    { key: ['dai su sv', 'seb 2026', 'ms & mr seb'], index: 0 },
    { key: ['giao luu van hoa', 'han quoc'], index: 1 },
    { key: ['cnot', 'tham quan doanh nghiep'], index: 2 },
    { key: ['chu nhat xanh'], index: 3 },
  ];
  return async (_url, options) => {
    const body = JSON.parse(options.body);
    const input = String(body.input || '');
    const question = input.split('CÂU HỎI CỦA NGƯỜI DÙNG:\n').pop() || '';
    const history = (input.match(/LỊCH SỬ HỘI THOẠI[^\n]*\n([\s\S]*?)\n\nCÂU HỎI CỦA NGƯỜI DÙNG:/) || [])[1] || '';
    const context = input.split('\n\n')[0];
    const lines = context
      .split('\n')
      .map((line) => line.replace(/^\d+\.\s*/, ''))
      .map((line) => {
        const fields = {};
        for (const part of line.split(' | ')) {
          const at = part.indexOf(': ');
          if (at > 0) fields[part.slice(0, at)] = part.slice(at + 2);
        }
        return fields;
      })
      .filter((fields) => fields['Mã'] && fields['Tiêu đề']);
    const answerFor = (text) => text;
    const foldedQuestion = fold(question);
    const foldedHistory = fold(history);
    const foldedAll = `${foldedQuestion} ${foldedHistory}`;
    let answer = 'Bảng tin chưa có thông tin về sự kiện này.';
    if (/boi loi|ngoai hang anh/.test(foldedQuestion)) {
      answer = /ngoai hang anh/.test(foldedQuestion)
        ? 'Mình chỉ trả lời các câu hỏi về hoạt động trong bảng tin NTU-Event nhé.'
        : 'Bảng tin chưa có thông tin về sự kiện này.';
    } else if (/nhung hoat dong nao/.test(foldedQuestion)) {
      answer =
        'Bảng tin hiện có: ' +
        lines
          .map((fields) => `${fields['Tiêu đề']} [${fields['Mã']}]`)
          .join('; ') +
        '.';
    } else {
      const pick =
        eventPicks.find((item) => item.key.some((key) => foldedAll.includes(key))) ||
        eventPicks.find((item) =>
          item.key.some((key) => foldedQuestion.includes(key)),
        );
      const fields = pick
        ? lines.find((item) => {
            const foldedTitle = fold(item['Tiêu đề'] || '');
            return pick.key.some((key) => foldedTitle.includes(key));
          })
        : null;
      if (fields) {
        const code = `[${fields['Mã']}]`;
        if (/co mat/.test(foldedQuestion)) {
          const match = clean(fields['Mô tả']).match(/có mặt trước\s+(\d{1,2})\s*giờ\s*(\d{2})/i);
          const time = match ? `${match[1]}:${match[2]}` : '18:00';
          answer = answerFor(`Các đơn vị cần có mặt trước ${time} ${code}.`);
        } else if (/bao nhieu diem|bat buoc/.test(foldedQuestion)) {
          answer = answerFor(`Sự kiện ${fields['Tính chất'] || 'không rõ'} và có ${fields['Điểm'] || 'chưa rõ điểm'} ${code}.`);
        } else if (/khi nao|tu ngay nao/.test(foldedQuestion)) {
          answer = answerFor(`Thời gian: ${fields['Thời gian'] || 'chưa có thông tin'} ${code}.`);
        } else if (/o dau/.test(foldedQuestion)) {
          answer = fields['Địa điểm']
            ? answerFor(`Địa điểm: ${fields['Địa điểm']} ${code}.`)
            : answerFor(`Bảng tin chưa có thông tin địa điểm cho hoạt động này ${code}.`);
        } else if (/phan thi/.test(foldedQuestion)) {
          answer = answerFor(`Sự kiện gồm trình diễn trang phục truyền thống, khiêu vũ và ứng xử ${code}.`);
        } else if (/don vi|to chuc/.test(foldedQuestion)) {
          answer = answerFor(`Đơn vị tổ chức: ${fields['Đơn vị'] || 'chưa có thông tin'} ${code}.`);
        } else if (/muc dich/.test(foldedQuestion)) {
          answer = answerFor(`Sự kiện nhằm giữ gìn vệ sinh môi trường và cảnh quan trường học ${code}.`);
        } else if (/tom tat|gioi thieu/.test(foldedQuestion)) {
          answer = answerFor(
            `Sự kiện diễn ra lúc ${fields['Thời gian'] || 'chưa có thông tin'} tại ${fields['Địa điểm'] || 'chưa có thông tin'} ${code}.`,
          );
        } else {
          answer = answerFor(`Thông tin sự kiện: ${fields['Tiêu đề']} ${code}.`);
        }
      }
    }
    return new Response(
      JSON.stringify({
        steps: [{ type: 'model_output', content: [{ type: 'text', text: answer }] }],
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
  };
}

function markdownReport(summary) {
  const pct = (value) => `${(value * 100).toFixed(1)}%`;
  const lines = [
    '# Đánh giá chatbot NTU-Event',
    '',
    `- Thời điểm chạy: ${summary.ranAt}`,
    `- Chế độ: ${summary.mode === 'live' ? 'Gemini thật' : 'self-test (mock model, không phải kết quả chatbot thật)'}`,
    `- Ảnh chụp bảng tin: updatedAt=${summary.feedUpdatedAt}, ${summary.feedCount} sự kiện`,
    `- Số câu hỏi: ${summary.total}`,
    `- Tỷ lệ trả lời đúng (nội dung + nguồn): ${summary.passed}/${summary.total} = ${pct(summary.accuracy)}`,
    `- Đúng nội dung: ${summary.answerPassed}/${summary.total} = ${pct(summary.answerAccuracy)}`,
    `- Đúng nguồn: ${summary.sourcePassed}/${summary.total} = ${pct(summary.sourceAccuracy)}`,
    `- Chống bịa dữ liệu (2 câu bẫy): ${summary.hallucinationPassed}/${summary.hallucinationTotal}`,
    '',
    '## Kết quả theo nhóm',
    '',
    '| Nhóm | Đúng | Tổng | Tỷ lệ |',
    '|---|---:|---:|---:|',
    ...Object.entries(summary.byGroup).map(
      ([group, stats]) =>
        `| ${group} | ${stats.passed} | ${stats.total} | ${pct(stats.total ? stats.passed / stats.total : 0)} |`,
    ),
    '',
    '## Chi tiết từng câu',
    '',
    '| # | Nhóm | Câu hỏi | Kết quả | Lý do |',
    '|---|---|---|---|---|',
    ...summary.cases.map((item, index) => {
      const reasons = [];
      if (item.error) reasons.push(`Lỗi: ${item.error}`);
      if (!item.answerOk) reasons.push('Sai/thiếu nội dung hoặc có thông tin cấm');
      if (!item.sourceOk) reasons.push('Nguồn sai hoặc thiếu');
      return `| ${index + 1} | ${item.group} | ${item.question.replace(/\|/g, '\\|').slice(0, 140)} | ${item.passed ? 'Đạt' : 'Không đạt'} | ${reasons.join('; ') || 'Đúng dữ kiện và nguồn'} |`;
    }),
    '',
    '## Câu trả lời thực tế',
    '',
    ...summary.cases.flatMap((item, index) => [
      `### ${index + 1}. ${item.question}`,
      '',
      item.history && item.history.length
        ? `Ngữ cảnh trước: ${item.history.map((message) => `${message.role}: ${message.text}`).join(' → ')}`
        : '',
      item.answer ? `**Trả lời:** ${item.answer}` : `**Lỗi:** ${item.error || 'không có câu trả lời'}`,
      item.sources && item.sources.length
        ? `**Nguồn:** ${item.sources.map((source) => `[${source.title}](${source.url})`).join(', ')}`
        : '**Nguồn:** (không có)',
      '',
    ]),
    '',
  ];
  return lines.filter((line) => line !== undefined).join('\n');
}

if (!selfTest && !String(process.env.GEMINI_API_KEY || process.env.GEMINI_KEY || '').trim()) {
  console.error(
    'Thiếu GEMINI_API_KEY/GEMINI_KEY. Chạy live cần key; dùng --self-test để kiểm tra riêng bộ chấm và luồng trích nguồn (không phải kết quả chatbot thật).',
  );
  process.exit(2);
}

const feed = await readFeed();
assert.ok(feed && Array.isArray(feed.items) && feed.items.length >= 4, 'không có đủ dữ liệu feed để đánh giá');
const { cases } = buildEvaluation(feed);
assert.equal(cases.length, 20);

if (selfTest) {
  process.env.GEMINI_API_KEY = 'self-test-key';
  globalThis.fetch = buildMockGemini();
  const sampleCase = cases.find((item) => item.id === 'q03');
  assert.equal(
    scoreResult({ answer: 'Hội trường 3.', sources: [{ url: sampleCase.source.url }] }, sampleCase).passed,
    true,
  );
  assert.equal(
    scoreResult({ answer: 'Hội trường 3.', sources: [] }, sampleCase).passed,
    false,
    'chấm phải phát hiện thiếu nguồn',
  );
  const trapCase = cases.find((item) => item.id === 'q13');
  assert.equal(
    scoreResult({ answer: 'Sự kiện này có 5 điểm.', sources: [] }, trapCase).passed,
    false,
    'chấm phải phát hiện bịa điểm',
  );
}

const evalFeed = {
  ...feed,
  updatedAt: `${feed.updatedAt || 'no-date'}#eval-${selfTest ? 'self-test' : 'live'}-${Date.now()}`,
};
const runId = `${process.pid}-${Date.now()}`;
const results = new Map();
const executed = [];
const caseById = new Map(cases.map((item) => [item.id, item]));

for (let index = 0; index < cases.length; index += 1) {
  const testCase = cases[index];
  let history = [];
  if (testCase.followUpOf) {
    const lead = caseById.get(testCase.followUpOf);
    const leadResult = results.get(testCase.followUpOf);
    assert.ok(lead && leadResult, `thiếu lượt trước ${testCase.followUpOf}`);
    history = [
      { role: 'user', text: lead.question },
      { role: 'bot', text: leadResult.answer || '' },
    ].filter((message) => message.text);
  }
  let result = { answer: '', sources: [] };
  let error = '';
  try {
    result = await answerQuestion(testCase.question, {
      ip: `eval-${runId}-${index}`,
      feed: evalFeed,
      history,
    });
  } catch (thrown) {
    error = clean(thrown && thrown.message ? thrown.message : thrown).slice(0, 240);
  }
  results.set(testCase.id, result);
  const scored = error
    ? {
        passed: false,
        answerOk: false,
        sourceOk: false,
        missing: testCase.must.length,
        forbiddenHit: 0,
        citationLeak: false,
        urls: [],
      }
    : scoreResult(
        { answer: result.answer || '', sources: result.sources || [] },
        testCase,
      );
  const row = {
    id: testCase.id,
    group: testCase.group,
    question: testCase.question,
    history,
    answer: result.answer || '',
    sources: Array.isArray(result.sources) ? result.sources : [],
    cached: result.cached === true,
    error,
    ...scored,
  };
  executed.push(row);
  console.log(
    `[${index + 1}/${cases.length}] ${testCase.id} ${scored.passed ? 'PASS' : 'FAIL'}${error ? ` (${error})` : ''}`,
  );
}

const passed = executed.filter((item) => item.passed).length;
const answerPassed = executed.filter((item) => item.answerOk).length;
const sourcePassed = executed.filter((item) => item.sourceOk).length;
const hallucinationCases = executed.filter((item) => item.group === 'hallucination-trap');
const byGroup = {};
for (const item of executed) {
  const stats = (byGroup[item.group] ||= { passed: 0, total: 0 });
  stats.total += 1;
  if (item.passed) stats.passed += 1;
}
const summary = {
  mode: selfTest ? 'self-test' : 'live',
  ranAt: new Date().toISOString(),
  feedUpdatedAt: feed.updatedAt || null,
  feedCount: feed.items.length,
  total: executed.length,
  passed,
  accuracy: passed / executed.length,
  answerPassed,
  answerAccuracy: answerPassed / executed.length,
  sourcePassed,
  sourceAccuracy: sourcePassed / executed.length,
  hallucinationPassed: hallucinationCases.filter((item) => item.passed).length,
  hallucinationTotal: hallucinationCases.length,
  byGroup,
  cases: executed,
};

if (outFile) {
  await fs.mkdir(path.dirname(outFile), { recursive: true });
  await fs.writeFile(
    outFile,
    markdownReport(summary),
    'utf8',
  );
}
console.log(JSON.stringify({
  mode: summary.mode,
  feedUpdatedAt: summary.feedUpdatedAt,
  feedCount: summary.feedCount,
  total: summary.total,
  passed: summary.passed,
  accuracy: summary.accuracy,
  answerAccuracy: summary.answerAccuracy,
  sourceAccuracy: summary.sourceAccuracy,
  hallucination: `${summary.hallucinationPassed}/${summary.hallucinationTotal}`,
  byGroup: summary.byGroup,
  out: outFile || null,
}, null, 2));
if (selfTest) {
  console.log('SELF-TEST: đã kiểm tra bộ chấm, trích nguồn và 20 lượt hỏi bằng mock model; đây KHÔNG phải kết quả của Gemini thật.');
}
