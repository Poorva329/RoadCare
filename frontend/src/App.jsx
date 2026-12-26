import { useEffect, useState } from 'react';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

const API = 'http://127.0.0.1:5000/api';
const icon = new L.Icon({
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41]
});

function App() {
  const [reports, setReports] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', location: '', severity: 'Medium' });
  const [photo, setPhoto] = useState(null);
  const [coords, setCoords] = useState({ latitude: '', longitude: '' });
  const [message, setMessage] = useState('');
  const [adminKey, setAdminKey] = useState('');

  async function loadReports() {
    try { const res = await axios.get(`${API}/reports`); setReports(res.data); }
    catch { setMessage('Cannot connect to backend. Start the Flask server first.'); }
  }
  useEffect(() => { loadReports(); }, []);

  function updateField(e) { setForm({ ...form, [e.target.name]: e.target.value }); }

  function useMyLocation() {
    if (!navigator.geolocation) { setMessage('Location is not supported by this browser.'); return; }
    navigator.geolocation.getCurrentPosition(
      p => {
        setCoords({ latitude: p.coords.latitude, longitude: p.coords.longitude });
        setForm(old => ({ ...old, location: old.location || 'My current location' }));
        setMessage('GPS location added.');
      },
      () => setMessage('Could not get location. Allow location permission or enter it manually.')
    );
  }

  async function submitReport(e) {
    e.preventDefault();
    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => data.append(key, value));
    data.append('latitude', coords.latitude);
    data.append('longitude', coords.longitude);
    if (photo) data.append('photo', photo);
    try {
      await axios.post(`${API}/reports`, data);
      setMessage('Report submitted successfully.');
      setForm({ title: '', description: '', location: '', severity: 'Medium' });
      setPhoto(null); setCoords({ latitude: '', longitude: '' });
      e.target.reset(); loadReports();
    } catch (err) { setMessage(err.response?.data?.error || 'Could not submit report.'); }
  }

  async function changeStatus(id, status) {
    try {
      await axios.patch(`${API}/reports/${id}/status`, { status }, { headers: { 'X-Admin-Key': adminKey } });
      setMessage(`Report #${id} updated.`); loadReports();
    } catch (err) { setMessage(err.response?.data?.error || 'Status update failed.'); }
  }

  const located = reports.filter(r => r.latitude != null && r.longitude != null);
  const center = located.length ? [located[0].latitude, located[0].longitude] : [13.0033, 76.1004];

  return <div>
    <header className="hero">
      <nav><div className="brand">🛣️ RoadCare</div><a href="#report">Report a road issue</a></nav>
      <div className="heroText">
        <span className="eyebrow">SAFER ROADS START WITH YOU</span>
        <h1>Spot a pothole?<br/><em>Report it. Track it.</em></h1>
        <p>Help your community identify damaged roads and follow repair progress.</p>
        <a className="primaryLink" href="#report">Report a pothole ↓</a>
      </div>
    </header>

    <main>
      <section className="stats">
        <div><strong>{reports.length}</strong><span>Total reports</span></div>
        <div><strong>{reports.filter(r => r.status === 'Resolved').length}</strong><span>Resolved</span></div>
        <div><strong>{reports.filter(r => r.status !== 'Resolved').length}</strong><span>Awaiting resolution</span></div>
      </section>

      {message && <div className="message" role="status">{message}<button onClick={() => setMessage('')}>×</button></div>}

      <section className="section twoCol" id="report">
        <div><span className="eyebrow">MAKE A DIFFERENCE</span><h2>Report a road problem</h2>
          <p className="muted">Share the location and details. Please report only genuine road issues.</p>
          <form onSubmit={submitReport} className="form">
            <label>Problem title<input name="title" value={form.title} onChange={updateField} placeholder="e.g. Large pothole near bus stop" required maxLength="120"/></label>
            <label>Describe the problem<textarea name="description" value={form.description} onChange={updateField} placeholder="Describe the road condition..." required rows="4"/></label>
            <label>Location / landmark<input name="location" value={form.location} onChange={updateField} placeholder="Road name, village, landmark..." required/></label>
            <button type="button" className="secondary" onClick={useMyLocation}>◎ Use my GPS location</button>
            {coords.latitude && <small>GPS: {Number(coords.latitude).toFixed(5)}, {Number(coords.longitude).toFixed(5)}</small>}
            <label>Severity<select name="severity" value={form.severity} onChange={updateField}><option>Low</option><option>Medium</option><option>High</option></select></label>
            <label>Upload a photo (optional)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => setPhoto(e.target.files[0])}/></label>
            <button className="submit" type="submit">Submit report</button>
          </form>
        </div>
        <aside className="note"><div className="noteIcon">📍</div><h3>Why report potholes?</h3><p>Reports help local teams understand where road repairs may be needed. Add a clear landmark and, if possible, a photo.</p><ul><li>Report the exact location</li><li>Choose an appropriate severity</li><li>Track status updates below</li></ul></aside>
      </section>

      <section className="section">
        <span className="eyebrow">ROAD ISSUE LOCATIONS</span><h2>Reported locations map</h2>
        <p className="muted">Only reports submitted with GPS coordinates appear as map pins.</p>
        <div className="map"><MapContainer center={center} zoom={12} scrollWheelZoom={true} key={center.join(',')}><TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>{located.map(r => <Marker key={r.id} position={[r.latitude, r.longitude]} icon={icon}><Popup><b>{r.title}</b><br/>{r.location}<br/>Status: {r.status}</Popup></Marker>)}</MapContainer></div>
      </section>

      <section className="section">
        <span className="eyebrow">COMMUNITY UPDATES</span><h2>Recent reports</h2>
        {reports.length === 0 ? <div className="empty">No reports yet. Be the first to report a road problem.</div> :
          <div className="reportGrid">{reports.map(r => <article className="reportCard" key={r.id}>
            {r.photo && <img className="reportPhoto" src={`http://127.0.0.1:5000/uploads/${r.photo}`} alt="Road issue"/>}
            <div className="cardTop"><span className="reportId">REPORT #{r.id}</span><span className={`status ${r.status.toLowerCase().replaceAll(' ', '-')}`}>{r.status}</span></div>
            <h3>{r.title}</h3><p>{r.description}</p><div className="location">📍 {r.location}</div>
            <div className="cardBottom"><span>Severity: <b>{r.severity}</b></span><span>{new Date(r.created_at).toLocaleDateString()}</span></div>
            <details className="admin"><summary>Admin: update status</summary><input value={adminKey} onChange={e => setAdminKey(e.target.value)} placeholder="Admin key" type="password"/><select defaultValue={r.status} onChange={e => changeStatus(r.id, e.target.value)}><option>Reported</option><option>Acknowledged</option><option>In Progress</option><option>Resolved</option></select></details>
          </article>)}</div>}
      </section>
    </main>
    <footer><b>RoadCare</b><span>Community-powered road reporting demo · Hassan, Karnataka</span></footer>
  </div>;
}
export default App;
