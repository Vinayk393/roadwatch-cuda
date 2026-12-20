import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDown, ArrowUpRight, Check, ChevronDown, Download, FileUp, Gauge, ImageOff, Layers3, RotateCcw } from 'lucide-react';
import './style.css';

const baseline = {
  project: 'RoadWatch CUDA', generated_at: '2026-12-20', dataset: 'RDD2022 Kaggle YOLO export',
  summary_only: true,
  summary: { images_processed: 180, detections: 205, model: 'Faster R-CNN ResNet50 FPN v2 · 1 epoch', device: 'cuda:0', gpu: 'Tesla T4', epochs: 1, confidence_threshold: 0.45, train_images: 840, validation_images: 180, test_images: 180, training_steps: 420, mean_training_loss: 0.29609, training_seconds: 374.8 },
  metrics: { iou_threshold: 0.5, confidence_threshold: 0.45, images: 180, true_positives: 47, false_positives: 158, false_negatives: 201, precision: 0.22926829268292684, recall: 0.18951612903225806 },
  items: []
};

const benchmark = {
  batch: 8, size: '512 × 512 RGB', gpu: 'Tesla T4', warmups: 5, repeats: 25,
  rows: [
    { id: 'cpu_numpy', name: 'CPU · NumPy', median_ms: 5.05984, p90_ms: 5.3504942, images_per_second: 1581.07766 },
    { id: 'pytorch_gpu_including_h2d', name: 'PyTorch · GPU + H2D', median_ms: 1.784368, p90_ms: 1.8418638, images_per_second: 4483.38011 },
    { id: 'custom_cuda_including_h2d', name: 'CuPy · RawKernel + H2D', median_ms: 1.341815, p90_ms: 1.3764862, images_per_second: 5962.07376 }
  ]
};

function dateLabel(value) {
  if (!value) return 'Date not reported';
  const [year, month, day] = value.split('-').map(Number);
  return year && month && day ? new Date(year, month - 1, day).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : value;
}

function App() {
  const [report, setReport] = useState(baseline);
  const [fileName, setFileName] = useState('Bundled baseline report');
  const [benchmarkMetric, setBenchmarkMetric] = useState('median_ms');
  const [view, setView] = useState('Raw frame');
  const [threshold, setThreshold] = useState(45);
  const [message, setMessage] = useState('');
  const rows = report.items || [];
  const f1 = report.metrics?.precision && report.metrics?.recall
    ? 2 * report.metrics.precision * report.metrics.recall / (report.metrics.precision + report.metrics.recall) : null;
  const values = benchmark.rows.map(row => row[benchmarkMetric]);
  const maxValue = Math.max(...values);
  const chartLabel = benchmarkMetric === 'median_ms' ? 'Median latency · ms' : benchmarkMetric === 'p90_ms' ? '90th percentile latency · ms' : 'Throughput · images/s';
  const chartValue = row => benchmarkMetric === 'images_per_second' ? `${Math.round(row[benchmarkMetric]).toLocaleString()} img/s` : `${row[benchmarkMetric].toFixed(2)} ms`;
  const [query, setQuery] = useState('');
  const visibleRows = useMemo(() => rows.filter(row => `${row.type || row.class || ''} ${row.id || ''} ${row.image || ''}`.toLowerCase().includes(query.toLowerCase())), [rows, query]);

  async function loadReport(file) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) throw new Error('Expected a report object with an items array.');
      if (parsed.summary_only && parsed.items.length) throw new Error('A summary-only report cannot contain detection rows.');
      setReport(parsed); setFileName(file.name); setMessage(`Loaded ${file.name}`);
    } catch (error) { setMessage(`Could not load report: ${error.message}`); }
  }

  function exportReport() {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = 'roadwatch-report.json'; link.click(); URL.revokeObjectURL(url);
  }

  return <main>
    <header className="masthead"><a className="wordmark" href="#top">ROADWATCH<span> / CUDA INSPECTION</span></a><nav aria-label="Page sections"><a href="#benchmark">Benchmark</a><a href="#iteration">Model notes</a><a href="#report">Report viewer</a></nav><span className="masthead-note"><i/> Kaggle · Tesla T4</span></header>
    <section className="hero" id="top">
      <div className="hero-copy"><p className="kicker">FIELD NOTES 01 <span>·</span> ROAD DAMAGE DETECTION</p><h1>Reading the road,<br/><em>one frame at a time.</em></h1><p className="dek">A reproducible RDD2022 inspection prototype, with its baseline, CUDA preprocessing measurements, and limits in plain view.</p><div className="hero-actions"><a className="text-link" href="#benchmark">Explore the benchmark <ArrowDown size={15}/></a><a className="text-link secondary" href="https://github.com/Vinayk393/roadwatch-cuda" target="_blank" rel="noreferrer">Source on GitHub <ArrowUpRight size={15}/></a></div></div>
      <div className="frame-stage" aria-label="Road image viewer; this project snapshot contains no sample road image">
        <div className="frame-topline"><span>TEST SET / IMAGE VIEWER</span><span>IMAGE ASSET NOT EXPORTED</span></div>
        <div className="frame-empty"><div className="frame-mark"><ImageOff size={25}/></div><b>No annotated frame in this report</b><span>The saved output has summary metrics only.<br/>Upload a report with images to inspect examples.</span></div>
        <div className="frame-controls"><div className="view-switch" role="group" aria-label="Image layer"><button className={view==='Raw frame'?'selected':''} onClick={()=>setView('Raw frame')}>Raw</button><button className={view==='Ground truth'?'selected':''} onClick={()=>setView('Ground truth')}>Ground truth</button><button className={view==='Prediction'?'selected':''} onClick={()=>setView('Prediction')}>Prediction</button></div><label className="threshold">CONF. {threshold}% <input aria-label="Confidence threshold" type="range" min="10" max="90" value={threshold} onChange={e=>setThreshold(Number(e.target.value))}/></label></div>
        <div className="frame-caption"><span>{view.toUpperCase()} · NO IMAGE DATA</span><span>THRESHOLD {threshold}%</span></div>
      </div>
      <div className="hero-metrics"><div><span>TEST mAP@0.5</span><b>—</b><small>Not measured</small></div><div><span>BASELINE F1</span><b>{f1 ? `${(f1*100).toFixed(1)}%` : '—'}</b><small>Derived from P / R</small></div><div><span>CUDA PREPROCESS</span><b>1.34<small> ms</small></b><small>Median · batch of 8</small></div></div>
    </section>

    <section className="section benchmark" id="benchmark"><div className="section-heading"><div><p className="kicker">01 / SYSTEMS MEASUREMENT</p><h2>Preprocessing, measured.</h2></div><p>Same uint8 NHWC input, float32 normalized NCHW output. 5 warmups · 25 repeats · batch 8.</p></div>
      <div className="benchmark-layout"><div className="chart"><div className="chart-head"><span>{chartLabel}</span><div className="segmented" role="group" aria-label="Benchmark measure"><button className={benchmarkMetric==='median_ms'?'selected':''} onClick={()=>setBenchmarkMetric('median_ms')}>Median</button><button className={benchmarkMetric==='p90_ms'?'selected':''} onClick={()=>setBenchmarkMetric('p90_ms')}>p90</button><button className={benchmarkMetric==='images_per_second'?'selected':''} onClick={()=>setBenchmarkMetric('images_per_second')}>img/s</button></div></div>{benchmark.rows.map((row,index)=><div className={`bar-row ${index===2?'accent':''}`} key={row.id}><span className="bar-name">{row.name}</span><div className="bar-track"><i style={{width:`${Math.max(3,row[benchmarkMetric]/maxValue*100)}%`}}/></div><b>{chartValue(row)}</b></div>)}<div className="axis"><span>0</span><span>{benchmarkMetric==='images_per_second'?'Higher is faster':'Lower is faster'}</span></div></div>
      <aside className="measurement"><p className="kicker">RUN CONFIGURATION</p><dl><div><dt>Device</dt><dd>Tesla T4</dd></div><div><dt>Input</dt><dd>512 × 512 RGB</dd></div><div><dt>Precision</dt><dd>float32 output</dd></div><div><dt>Warmup / repeats</dt><dd>5 / 25</dd></div><div><dt>Kernel check</dt><dd><Check size={13}/> max error 5.96e−8</dd></div></dl><p className="method">GPU timings include host-to-device transfer and synchronization; device-to-host transfer is excluded. These are preprocessing-only timings, not detector latency.</p></aside></div>
      <div className="scope-strip"><Gauge size={16}/><p><b>Scope:</b> CPU NumPy 5.060 ms · PyTorch GPU 1.784 ms · custom CUDA 1.342 ms median. Inputs are batched identically; output remains on the GPU for both GPU paths.</p><span>NO END-TO-END CLAIM</span></div>
    </section>

    <section className="section model-section" id="iteration"><div className="section-heading"><div><p className="kicker">02 / MODEL ITERATION</p><h2>A baseline, not a finish line.</h2></div><p>One training epoch on a fixed 70 / 15 / 15 image split. Validation-guided iteration and per-class AP have not been run.</p></div><div className="run-compare"><article className="run-card baseline-card"><div className="run-label"><span>RUN 01 · BASELINE</span><span>HELD-OUT TEST</span></div><h3>Faster R-CNN<br/>ResNet50 FPN v2</h3><p>840 train · 180 validation · 180 test images<br/>1 epoch · 420 steps · Tesla T4</p><div className="metric-pair"><div><span>PRECISION</span><b>22.93%</b></div><div><span>RECALL</span><b>18.95%</b></div><div><span>F1</span><b>{f1 ? `${(f1*100).toFixed(1)}%` : '—'}</b></div></div><div className="run-foot">CONFIDENCE 0.45 <span>IoU 0.50</span></div></article><article className="run-card pending-card"><div className="run-label"><span>RUN 02 · IMPROVED</span><span>NOT AVAILABLE</span></div><h3>Next experiment<br/>awaiting Kaggle output</h3><p>No second run, class-wise scores, or mAP is present in the saved artifacts. This panel stays empty until results are exported.</p><div className="unavailable"><Layers3 size={17}/> Per-class AP · PR curve · loss curve</div><div className="run-foot">NO TEST-SET TUNING CLAIMED <span>—</span></div></article></div>
      <div className="failures"><div className="failure-heading"><p className="kicker">ERROR ANALYSIS</p><h3>Failure cases need real frames.</h3></div><p>The current JSON contains no image-level predictions or annotated examples, so there are no defensible false-positive or missed-crack examples to show yet.</p><a href="#report" className="text-link">Load a detailed report <ArrowDown size={14}/></a></div>
    </section>

    <section className="section report-section" id="report"><div className="section-heading"><div><p className="kicker">03 / PORTFOLIO REPORT VIEWER</p><h2>Bring an inspection report.</h2></div><p>Summary-only files display the metrics they contain. Detailed Kaggle exports can populate image-level records below.</p></div><div className="report-toolbar"><div><b>{fileName}</b><span>{report.summary_only ? 'SUMMARY ONLY · NO INDIVIDUAL DETECTIONS' : `${rows.length} REPORT RECORDS`}</span></div><div className="report-actions"><label className="load-button"><FileUp size={16}/> Load report JSON<input type="file" accept="application/json,.json" onChange={event=>loadReport(event.target.files?.[0])}/></label><button className="quiet-button" onClick={exportReport}><Download size={15}/> Export current JSON</button><button className="reset-button" aria-label="Restore bundled baseline" onClick={()=>{setReport(baseline);setFileName('Bundled baseline report');setMessage('Bundled baseline restored')}}><RotateCcw size={15}/></button></div></div>{message&&<p className="feedback" role="status">{message}</p>}
      <div className="result-strip"><div><span>DATASET</span><b>{report.dataset || 'Not specified'}</b></div><div><span>MODEL / EPOCHS</span><b>{report.summary?.model || 'Not reported'}</b></div><div><span>TEST IMAGES</span><b>{report.metrics?.images ?? report.summary?.test_images ?? '—'}</b></div><div><span>PRECISION / RECALL</span><b>{report.metrics?.precision != null ? `${(report.metrics.precision*100).toFixed(1)}% / ${(report.metrics.recall*100).toFixed(1)}%` : 'Not measured'}</b></div><div><span>GPU</span><b>{report.summary?.gpu || report.summary?.device || 'Not reported'}</b></div><div><span>GENERATED</span><b>{dateLabel(report.generated_at)}</b></div></div>
      <div className="queue-head"><div><h3>Image-level inspection records <span>{visibleRows.length}</span></h3><p>Severity is a review-priority heuristic. Location is shown only when present in the report.</p></div><input aria-label="Search records" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Filter records"/></div><div className="records">{visibleRows.length ? visibleRows.map((row,index)=><article className="record" key={row.id || index}><span className="record-id">{row.id || `RECORD ${index+1}`}</span><b>{row.type || row.class || 'Defect'}</b><span>{row.image || row.frame || 'Image not identified'}</span><span>{row.confidence != null ? `${Math.round(row.confidence*100)}% confidence` : 'Confidence not reported'}</span><span>{row.severity || 'Priority not reported'}</span><span>{row.location || 'Location unavailable'}</span></article>) : <div className="no-records"><ImageOff size={18}/><span>{report.summary_only ? 'This verified baseline has no individual detections. No sample rows are invented.' : 'No records match this filter.'}</span></div>}</div>
    </section>
    <footer className="page-footer"><span>ROADWATCH CUDA · ENGINEERING CASE STUDY</span><span>Decision support only · verify defects in the field</span><a href="#top">Back to top <ChevronDown size={14}/></a></footer>
  </main>;
}

createRoot(document.getElementById('root')).render(<App/>);
