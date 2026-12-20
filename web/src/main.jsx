import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, ArrowUpRight, Check, ChevronDown, CircleHelp, CloudUpload, Download, FileText, Gauge, MapPin, Search, ShieldAlert, SlidersHorizontal, TriangleAlert } from 'lucide-react';
import './style.css';

const example = {
  "project": "RoadWatch CUDA",
  "generated_at": "2026-12-20",
  "dataset": "RDD2022 Kaggle YOLO export",
  "illustrative": false,
  "summary_only": true,
  "summary": {
    "images_processed": 180,
    "detections": 205,
    "model": "Faster R-CNN ResNet50 FPN v2; 1 epoch fine-tune",
    "device": "cuda:0",
    "gpu": "Tesla T4",
    "epochs": 1,
    "confidence_threshold": 0.45,
    "train_images": 840,
    "validation_images": 180,
    "test_images": 180,
    "training_steps": 420,
    "mean_training_loss": 0.29609,
    "training_seconds": 374.8
  },
  "metrics": {
    "name": "micro precision/recall at IoU 0.50",
    "iou_threshold": 0.5,
    "confidence_threshold": 0.45,
    "images": 180,
    "true_positives": 47,
    "false_positives": 158,
    "false_negatives": 201,
    "precision": 0.22926829268292684,
    "recall": 0.18951612903225806
  },
  "custom_cuda_kernel_check": {
    "executed_on": "Tesla T4",
    "visible_t4_count": 2,
    "max_absolute_error": 5.960464477539063e-08,
    "passed": true,
    "speed_benchmark_available": false
  },
  "items": []
};
const severityClass = s => (s || 'low').toLowerCase();
function App() {
  const [report, setReport] = useState(example);
  React.useEffect(() => { fetch('/roadwatch-baseline.json').then(r => r.ok ? r.json() : example).then(setReport).catch(() => {}); }, []);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All issues');
  const [fileName, setFileName] = useState('');
  const rows = report.items || [];
  const counts = useMemo(() => rows.reduce((a,x)=>{ const key=x.type||x.class||'Unknown'; a[key]=(a[key]||0)+1; return a; },{}), [rows]);
  const visible = rows.filter(x => `${x.type||x.class} ${x.code||''} ${x.id||''}`.toLowerCase().includes(query.toLowerCase()) && (filter==='All issues'||x.severity===filter));
  async function loadFile(file) {
    if (!file) return;
    try {
      const parsed=JSON.parse(await file.text());
      if (!Array.isArray(parsed.items)) throw new Error('Report must contain an items array.');
      if (parsed.summary_only && parsed.items.length) throw new Error('A summary_only report must not contain detection rows.');
      setReport(parsed); setFileName(file.name);
    } catch(e) { alert(`Could not load report: ${e.message}`); }
  }
  const stat = (label,value,sub,Icon) => <div className="stat"><div className="stat-top"><span>{label}</span><Icon size={17}/></div><strong>{value}</strong><small>{sub}</small></div>;
  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><span className="brand-mark"><Activity size={19}/></span><span>roadwatch</span></div><div className="side-label">WORKSPACE</div><button className="nav active"><Gauge size={17}/> Overview</button><button className="nav"><TriangleAlert size={17}/> Inspections <span className="nav-count">{rows.length}</span></button><button className="nav"><FileText size={17}/> Reports</button><div className="side-label lower">PROJECT</div><div className="project-switch"><span className="project-dot"/> Road damage pilot <ChevronDown size={15}/></div><div className="sidebar-bottom"><div className="gpu-badge"><span className="green-dot"/><div><b>Kaggle notebook</b><small>CUDA report viewer</small></div></div><div className="profile"><div className="avatar">VK</div><div><b>Project workspace</b><small>Local demo</small></div></div></div></aside>
    <main className="main"><header className="topbar"><div className="crumb">Projects <span>/</span> Road damage pilot</div><div className="top-actions"><span className="status"><i/> Report viewer</span><label className="upload-button"><CloudUpload size={16}/> Load report JSON<input type="file" accept="application/json,.json" onChange={e=>loadFile(e.target.files?.[0])}/></label></div></header>
      <section className="content"><div className="eyebrow">FIELD OPERATIONS <span>·</span> ROAD CONDITION</div><div className="heading-row"><div><h1>Road inspection overview</h1><p className="lead">Review detected road defects and prepare a prioritized inspection list.</p></div><button className="date-chip"><span className="green-dot"/> {report.generated_at ? new Date(report.generated_at).toLocaleDateString() : 'Sample report'} <ChevronDown size={15}/></button></div>
      {report.illustrative && <div className="notice"><CircleHelp size={17}/><span><b>Illustrative preview.</b> These rows are sample UI content, not model predictions. Load a JSON report exported from Kaggle to view real results.</span></div>}
      {!report.illustrative && <div className="notice success"><Check size={17}/><span>Loaded <b>{fileName || 'Kaggle report'}</b>. The current baseline test results are low; use them for iteration, not deployment claims.</span></div>}
      {!report.illustrative && report.summary_only && <div className="notice"><CircleHelp size={17}/><span>This file contains run metrics only; it has no per-image detections. Load the full Kaggle report JSON to populate the inspection queue.</span></div>}
      <div className="stats-grid">{stat('Images processed',report.summary?.images_processed ?? rows.length,'From the loaded report',FileText)}{stat('Detected issues',report.summary?.detections ?? rows.length,'Across supported defect types',ShieldAlert)}{stat('High priority',rows.length ? rows.filter(x=>x.severity==='High').length : (report.illustrative ? 0 : 'N/A'),rows.length ? 'Triage heuristic' : 'No detection rows loaded',TriangleAlert)}{stat('Inference device',report.summary?.device||'Not reported','Use notebook metadata',Gauge)}</div>
      <div className="panel-grid"><section className="panel categories"><div className="panel-head"><div><h2>Defects by category</h2><p>Counts from the loaded report</p></div><button className="icon-button"><ArrowUpRight size={16}/></button></div><div className="category-list">{Object.entries(counts).length ? Object.entries(counts).map(([name,count])=><div className="category-row" key={name}><div className="cat-left"><span className="cat-icon"><TriangleAlert size={16}/></span><span>{name}</span></div><div className="bar-wrap"><span style={{width:`${Math.max(8, count/Math.max(...Object.values(counts))*100)}%`}}/></div><b>{count}</b></div>) : <div className="empty">No detections in this report.</div>}</div><div className="panel-foot"><span>Severity is a review priority, not a road-safety determination.</span></div></section>
      <section className="panel coverage"><div className="panel-head"><div><h2>Inspection summary</h2><p>Run metadata</p></div><span className="subtle-tag">{report.summary?.model||'Model not reported'}</span></div><div className="summary-box"><div className="summary-icon"><Activity size={19}/></div><div><b>{report.summary_only ? 'Run summary only' : `${rows.length} report records`}</b><p>{report.generated_at ? `Generated ${new Date(report.generated_at).toLocaleString()}` : 'Load a Kaggle JSON export to replace the sample.'}</p></div></div><div className="summary-lines"><div><span>Dataset</span><b>{report.dataset || 'Not specified'}</b></div><div><span>GPU</span><b>{report.summary?.gpu || 'Not specified'}</b></div><div><span>Test precision · IoU 0.50</span><b>{report.metrics?.precision != null ? `${(report.metrics.precision*100).toFixed(1)}%` : 'Not measured'}</b></div><div><span>Test recall · IoU 0.50</span><b>{report.metrics?.recall != null ? `${(report.metrics.recall*100).toFixed(1)}%` : 'Not measured'}</b></div><div><span>GPS fields</span><b>{rows.some(r=>r.location) ? 'Present in report' : 'Unavailable'}</b></div></div></section></div>
      <section className="panel table-panel"><div className="panel-head table-title"><div><h2>Inspection queue <span className="count-pill">{visible.length}</span></h2><p>Review candidate defects before dispatching an inspection.</p></div><button className="export-button" onClick={()=>{const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='roadwatch-report.json';a.click();URL.revokeObjectURL(a.href)}}><Download size={15}/> Export JSON</button></div><div className="table-tools"><label className="search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search defect or ID"/></label><label className="filter"><SlidersHorizontal size={15}/><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All issues</option><option>High</option><option>Medium</option><option>Low</option></select><ChevronDown size={13}/></label></div><div className="table-scroll"><table><thead><tr><th>ISSUE</th><th>DEFECT TYPE</th><th>FRAME / IMAGE</th><th>CONFIDENCE</th><th>REVIEW PRIORITY</th><th>LOCATION</th></tr></thead><tbody>{visible.map((r,i)=><tr key={r.id||i}><td><span className="issue-id"><span className="issue-dot"/> {r.id||`ISSUE-${String(i+1).padStart(3,'0')}`}</span></td><td><div className="type-cell">{r.type||r.class||'Unknown'}<small>{r.code||'—'}</small></div></td><td>{r.frame!=null?`Frame ${r.frame}`:r.image||'—'}</td><td><span className="confidence"><span style={{width:`${Math.round((r.confidence||0)*100)}%`}}/></span><small>{Math.round((r.confidence||0)*100)}%</small></td><td><span className={`severity ${severityClass(r.severity)}`}>{r.severity||'Unrated'}</span></td><td className="location"><MapPin size={13}/>{r.location||'Not available'}</td></tr>)}{!visible.length&&<tr><td colSpan="6" className="empty">{report.summary_only ? 'This verified baseline has no individual detections. No sample rows are invented.' : 'No records match these filters.'}</td></tr>}</tbody></table></div><div className="table-bottom"><span>{fileName ? `Viewing ${fileName}` : (report.illustrative ? 'Illustrative sample records' : (report.summary_only ? 'Summary-only verified baseline' : 'Loaded detection report'))}</span><span>Review all detections before taking action</span></div></section>
      <footer><span>ROADWATCH <i>·</i> CUDA ROAD DAMAGE PROTOTYPE</span><span>Predictions are decision-support only; verify defects in the field.</span></footer></section></main></div>
}

createRoot(document.getElementById('root')).render(<App/>);
