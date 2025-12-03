export default function HomePage() {
  return (
    <div style={{
      fontFamily: 'system-ui, -apple-system, sans-serif',
      maxWidth: '800px',
      margin: '0 auto',
      padding: '40px 20px',
      lineHeight: '1.6',
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #00E5FF 0%, #FF00E5 50%, #39FF14 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        fontSize: '48px',
        fontWeight: 'bold',
        marginBottom: '20px',
      }}>
        ⚡ Training Souls API
      </div>

      <p style={{ fontSize: '20px', color: '#666', marginBottom: '40px' }}>
        Backend API for the Training Souls mobile app
      </p>

      <div style={{
        background: '#f5f5f5',
        padding: '20px',
        borderRadius: '8px',
        marginBottom: '30px',
      }}>
        <h2>✅ System Status: Online</h2>
        <p>API Version: v1</p>
        <p>Base URL: <code>/api/mobile/v1</code></p>
      </div>

      <h2>📚 Available Endpoints</h2>

      <div style={{ marginBottom: '20px' }}>
        <h3>🦍 Souls</h3>
        <ul>
          <li><code>GET /api/mobile/v1/souls</code> - List all 12 Training Souls</li>
          <li><code>GET /api/mobile/v1/souls/:slug</code> - Get soul details</li>
        </ul>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>🎯 Quiz</h3>
        <ul>
          <li><code>GET /api/mobile/v1/quiz/questions</code> - Get quiz questions</li>
          <li><code>POST /api/mobile/v1/quiz/submit</code> - Submit quiz answers</li>
        </ul>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>💬 Reviews</h3>
        <ul>
          <li><code>GET /api/mobile/v1/reviews</code> - List reviews</li>
          <li><code>POST /api/mobile/v1/reviews</code> - Create review (auth)</li>
          <li><code>PUT /api/mobile/v1/reviews/:id/vote</code> - Vote (auth)</li>
        </ul>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>👤 User</h3>
        <ul>
          <li><code>GET /api/mobile/v1/user/profile</code> - Get profile (auth)</li>
          <li><code>PUT /api/mobile/v1/user/profile</code> - Update profile (auth)</li>
          <li><code>GET /api/mobile/v1/user/favorites</code> - List favorites (auth)</li>
          <li><code>POST /api/mobile/v1/user/favorites</code> - Add favorite (auth)</li>
        </ul>
      </div>

      <div style={{ marginBottom: '40px' }}>
        <h3>💊 Ingredients</h3>
        <ul>
          <li><code>GET /api/mobile/v1/ingredients</code> - List all ingredients</li>
        </ul>
      </div>

      <div style={{
        background: '#0A0E27',
        color: '#00E5FF',
        padding: '20px',
        borderRadius: '8px',
      }}>
        <h3>📖 Documentation</h3>
        <p>See <a href="/API_DOCS.md" style={{ color: '#FF00E5' }}>API_DOCS.md</a> for complete API reference with request/response examples.</p>
        <p>Setup instructions: <a href="/README.md" style={{ color: '#39FF14' }}>README.md</a></p>
      </div>

      <footer style={{
        marginTop: '60px',
        paddingTop: '20px',
        borderTop: '1px solid #ddd',
        color: '#999',
        textAlign: 'center',
      }}>
        <p>Built with ⚡ by 2HLABS</p>
        <p style={{ fontSize: '14px' }}>Training Souls - Find Your Perfect Pre-Workout Match</p>
      </footer>
    </div>
  );
}
