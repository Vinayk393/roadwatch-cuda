import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDown, ArrowUpRight, Check, ChevronDown, Download, FileUp, Gauge, ImageOff, Layers3, RotateCcw } from 'lucide-react';
import './style.css';

const benchmarkSources = [
  ['cpu_numpy', 'CPU · NumPy'],
  ['pytorch_gpu_including_h2d', 'PyTorch · GPU + H2D'],
  ['custom_cuda_including_h2d', 'CuPy · RawKernel + H2D']
];

function dateLabel(value) {
  if (!value) return 'Date not reported';
  const [year, month, day] = value.split('-').map(Number);
  return year && month && day ? new Date(year, month - 1, day).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : value;
}

function App() {
  const [baselineReport, setBaselineReport] = useState(null);
  const [report, setReport] = useState(null);
  const [benchmark, setBenchmark] = useState(null);
  const [fileName, setFileName] = useState('Bundled baseline report');
  const [benchmarkMetric, setBenchmarkMetric] = useState('median_ms');
  const [message, setMessage] = useState('');
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/roadwatch-baseline.json').then(response => { if (!response.ok) throw new Error('Baseline report unavailable'); return response.json(); }),
      fetch('/preprocess_benchmark.json').then(response => { if (!response.ok) throw new Error('Benchmark report unavailable'); return response.json(); })
    ]).then(([baselineData, benchmarkData]) => {
      if (!active) return;
      setBaselineReport(baselineData);
      setReport(baselineData);
      setBenchmark(benchmarkData);
    }).catch(error => { if (active) setMessage(`Could not load bundled project data: ${error.message}`); });
    return () => { active = false; };
  }, []);
  const rows = report?.items || [];
  const baselineMetrics = baselineReport?.metrics;
  const f1 = baselineMetrics?.precision && baselineMetrics?.recall
    ? 2 * baselineMetrics.precision * baselineMetrics.recall / (baselineMetrics.precision + baselineMetrics.recall) : null;
  const benchmarkRows = benchmarkSources.map(([id, name]) => ({ id, name, ...benchmark?.measurements?.[id] })).filter(row => row.median_ms != null);
  const values = benchmarkRows.map(row => row[benchmarkMetric]);
  const maxValue = Math.max(...values);
  const chartLabel = benchmarkMetric === 'median_ms' ? 'Median latency · ms' : benchmarkMetric === 'p90_ms' ? '90th percentile latency · ms' : 'Throughput · images/s';
  const chartValue = row => benchmarkMetric === 'images_per_second' ? `${Math.round(row[benchmarkMetric]).toLocaleString()} img/s` : `${row[benchmarkMetric].toFixed(2)} ms`;
  const [query, setQuery] = useState('');
  const visibleRows = useMemo(() => rows.filter(row => `${row.type || row.class || ''} ${row.id || ''} ${row.image || ''}`.toLowerCase().includes(query.toLowerCase())), [rows, query]);

  if (!report || !baselineReport || !benchmark) return <main className="load-state"><span className="kicker">ROADWATCH / REPORT DATA</span><h1>Loading the saved run artifacts.</h1><p role="status">{message || 'Reading the bundled baseline and preprocessing benchmark JSON.'}</p></main>;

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
      <div className="frame-stage" aria-label="Held-out model evaluation evidence">
        <div className="frame-topline"><span>HELD-OUT TEST / BASELINE EVIDENCE</span><span>{baselineMetrics?.images ?? '—'} IMAGES · IoU 0.50</span></div>
        <div className="evidence-summary"><div className="evidence-title"><span>COUNTED MATCHES</span><b>Detection totals</b><small>Confidence threshold {baselineMetrics?.confidence_threshold ?? '—'}</small></div><div className="evidence-counts"><div><b>{baselineMetrics?.true_positives ?? '—'}</b><span>TRUE POSITIVES</span></div><div><b>{baselineMetrics?.false_positives ?? '—'}</b><span>FALSE POSITIVES</span></div><div><b>{baselineMetrics?.false_negatives ?? '—'}</b><span>FALSE NEGATIVES</span></div></div><p>Per-image predictions and annotated frames were not included in the saved Kaggle report.</p></div>
        <div className="frame-caption"><span>SUMMARY REPORT · NO FRAME ASSETS</span><span>MODEL: BASELINE / 1 EPOCH</span></div>
      </div>
      <div className="hero-metrics"><div><span>TEST mAP@0.5</span><b>—</b><small>Not measured</small></div><div><span>BASELINE F1</span><b>{f1 ? `${(f1*100).toFixed(1)}%` : '—'}</b><small>Derived from baseline P / R</small></div><div><span>CUDA PREPROCESS</span><b>{benchmarkRows.find(row=>row.id==='custom_cuda_including_h2d')?.median_ms.toFixed(2) ?? '—'}<small> ms</small></b><small>Median · batch of {benchmark.batch_size}</small></div></div>
    </section>

    <section className="section benchmark" id="benchmark"><div className="section-heading"><div><p className="kicker">01 / SYSTEMS MEASUREMENT</p><h2>Preprocessing, measured.</h2></div><p>Same uint8 NHWC input, float32 normalized NCHW output. {benchmark.warmup_runs} warmups · {benchmark.repeats} repeats · batch {benchmark.batch_size}.</p></div>
      <div className="benchmark-layout"><div className="chart"><div className="chart-head"><span>{chartLabel}</span><div className="segmented" role="group" aria-label="Benchmark measure"><button className={benchmarkMetric==='median_ms'?'selected':''} onClick={()=>setBenchmarkMetric('median_ms')}>Median</button><button className={benchmarkMetric==='p90_ms'?'selected':''} onClick={()=>setBenchmarkMetric('p90_ms')}>p90</button><button className={benchmarkMetric==='images_per_second'?'selected':''} onClick={()=>setBenchmarkMetric('images_per_second')}>img/s</button></div></div>{benchmarkRows.map((row,index)=><div className={`bar-row ${index===2?'accent':''}`} key={row.id}><span className="bar-name">{row.name}</span><div className="bar-track"><i style={{width:`${Math.max(3,row[benchmarkMetric]/maxValue*100)}%`}}/></div><b>{chartValue(row)}</b></div>)}<div className="axis"><span>0</span><span>{benchmarkMetric==='images_per_second'?'Higher is faster':'Lower is faster'}</span></div></div>
      <aside className="measurement"><p className="kicker">RUN CONFIGURATION</p><dl><div><dt>Device</dt><dd>{benchmark.gpu}</dd></div><div><dt>Input</dt><dd>{benchmark.image_shape_hwc[0]} × {benchmark.image_shape_hwc[1]} RGB</dd></div><div><dt>Precision</dt><dd>{benchmark.precision}</dd></div><div><dt>Warmup / repeats</dt><dd>{benchmark.warmup_runs} / {benchmark.repeats}</dd></div><div><dt>Kernel check</dt><dd><Check size={13}/> max error {benchmark.custom_cuda_max_abs_error.toExponential(2)}</dd></div></dl><p className="method">GPU timings include host-to-device transfer and synchronization; device-to-host transfer is excluded. These are preprocessing-only timings, not detector latency.</p></aside></div>
      <div className="scope-strip"><Gauge size={16}/><p><b>Scope:</b> {benchmarkRows.map(row=>`${row.name}: ${row.median_ms.toFixed(3)} ms`).join(' · ')} median. Inputs are batched identically; output remains on the GPU for both GPU paths.</p><span>NO END-TO-END CLAIM</span></div>
    </section>

    <section className="section model-section" id="iteration"><div className="section-heading"><div><p className="kicker">02 / MODEL ITERATION</p><h2>A baseline, not a finish line.</h2></div><p>One training epoch on a fixed 70 / 15 / 15 image split. Validation-guided iteration and per-class AP have not been run.</p></div><div className="run-compare"><article className="run-card baseline-card"><div className="run-label"><span>RUN 01 · BASELINE</span><span>HELD-OUT TEST</span></div><h3>{baselineReport.summary?.model?.split(' · ')[0] || 'Baseline model'}</h3><p>{baselineReport.summary?.train_images ?? '—'} train · {baselineReport.summary?.validation_images ?? '—'} validation · {baselineMetrics?.images ?? '—'} test images<br/>{baselineReport.summary?.epochs ?? '—'} epoch · {baselineReport.summary?.training_steps ?? '—'} steps · {baselineReport.summary?.gpu || 'GPU not reported'}</p><div className="metric-pair"><div><span>PRECISION</span><b>{baselineMetrics?.precision != null ? `${(baselineMetrics.precision*100).toFixed(2)}%` : '—'}</b></div><div><span>RECALL</span><b>{baselineMetrics?.recall != null ? `${(baselineMetrics.recall*100).toFixed(2)}%` : '—'}</b></div><div><span>F1</span><b>{f1 ? `${(f1*100).toFixed(1)}%` : '—'}</b></div></div><div className="run-foot">CONFIDENCE {baselineMetrics?.confidence_threshold ?? '—'} <span>IoU {baselineMetrics?.iou_threshold?.toFixed(2) ?? '—'}</span></div></article><article className="run-card pending-card"><div className="run-label"><span>RUN 02 · IMPROVED</span><span>NOT AVAILABLE</span></div><h3>Next experiment<br/>awaiting Kaggle output</h3><p>No second run, class-wise scores, or mAP is present in the saved artifacts. This panel stays empty until results are exported.</p><div className="unavailable"><Layers3 size={17}/> Per-class AP · PR curve · loss curve</div><div className="run-foot">NO TEST-SET TUNING CLAIMED <span>—</span></div></article></div>
      <div className="failures"><div className="failure-heading"><p className="kicker">ERROR ANALYSIS</p><h3>Failure cases need real frames.</h3></div><p>The current JSON contains no image-level predictions or annotated examples, so there are no defensible false-positive or missed-crack examples to show yet.</p><a href="#report" className="text-link">Load a detailed report <ArrowDown size={14}/></a></div>
    </section>

    <section className="section report-section" id="report"><div className="section-heading"><div><p className="kicker">03 / PORTFOLIO REPORT VIEWER</p><h2>Bring an inspection report.</h2></div><p>Summary-only files display the metrics they contain. Detailed Kaggle exports can populate image-level records below.</p></div><div className="report-toolbar"><div><b>{fileName}</b><span>{report.summary_only ? 'SUMMARY ONLY · NO INDIVIDUAL DETECTIONS' : `${rows.length} REPORT RECORDS`}</span></div><div className="report-actions"><label className="load-button"><FileUp size={16}/> Load report JSON<input type="file" accept="application/json,.json" onChange={event=>loadReport(event.target.files?.[0])}/></label><button className="quiet-button" onClick={exportReport}><Download size={15}/> Export current JSON</button><button className="reset-button" aria-label="Restore bundled baseline" onClick={()=>{setReport(baselineReport);setFileName('Bundled baseline report');setMessage('Bundled baseline restored')}}><RotateCcw size={15}/></button></div></div>{message&&<p className="feedback" role="status">{message}</p>}
      <div className="result-strip"><div><span>DATASET</span><b>{report.dataset || 'Not specified'}</b></div><div><span>MODEL / EPOCHS</span><b>{report.summary?.model || 'Not reported'}</b></div><div><span>TEST IMAGES</span><b>{report.metrics?.images ?? report.summary?.test_images ?? '—'}</b></div><div><span>PRECISION / RECALL</span><b>{report.metrics?.precision != null ? `${(report.metrics.precision*100).toFixed(1)}% / ${(report.metrics.recall*100).toFixed(1)}%` : 'Not measured'}</b></div><div><span>GPU</span><b>{report.summary?.gpu || report.summary?.device || 'Not reported'}</b></div><div><span>GENERATED</span><b>{dateLabel(report.generated_at)}</b></div></div>
      <div className="queue-head"><div><h3>Image-level inspection records <span>{visibleRows.length}</span></h3><p>Severity is a review-priority heuristic. Location is shown only when present in the report.</p></div><input aria-label="Search records" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Filter records"/></div><div className="records">{visibleRows.length ? visibleRows.map((row,index)=><article className="record" key={row.id || index}><span className="record-id">{row.id || `RECORD ${index+1}`}</span><b>{row.type || row.class || 'Defect'}</b><span>{row.image || row.frame || 'Image not identified'}</span><span>{row.confidence != null ? `${Math.round(row.confidence*100)}% confidence` : 'Confidence not reported'}</span><span>{row.severity || 'Priority not reported'}</span><span>{row.location || 'Location unavailable'}</span></article>) : <div className="no-records"><ImageOff size={18}/><span>{report.summary_only ? 'This verified baseline has no individual detections. No sample rows are invented.' : 'No records match this filter.'}</span></div>}</div>
    </section>
    <footer className="page-footer"><span>ROADWATCH CUDA · ENGINEERING CASE STUDY</span><span>Decision support only · verify defects in the field</span><a href="#top">Back to top <ChevronDown size={14}/></a></footer>
  </main>;
}

createRoot(document.getElementById('root')).render(<App/>);
