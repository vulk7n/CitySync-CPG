# CitySync 🏙️

A modern community-driven platform for reporting and tracking city infrastructure issues with AI-powered analysis and community voting features.

## ✨ Features

### 🤖 AI-Powered Issue Analysis
- **Smart Photo Analysis**: Upload a photo and get automatic title, description, category, and priority suggestions
- **Powered by Google Gemini AI**: Advanced image recognition for accurate issue categorization
- **Location Detection**: Automatic coordinate-based location detection and address resolution

### 🗳️ Community Voting System
- **Interactive Voting**: Upvote and downvote issues that matter to you
- **Real-time Updates**: Vote counts update immediately across the platform
- **Community Engagement**: See what issues are trending in your city
- **Comprehensive Statistics**: Detailed voting analytics in issue details

### 📊 Smart Dashboard
- **My Reports**: Track all your submitted issues with status updates
- **Community Reports**: Browse all reports in your city with advanced filtering
- **Status Tracking**: Real-time status updates (Open, In Progress, Resolved)
- **Priority Management**: High, Medium, Low priority classification

### 🌤️ Location & Weather Integration
- **Weather Data**: Real-time weather information for your city
- **Air Quality Index**: Current AQI data for environmental awareness
- **Pincode-based Location**: Automatic city detection via pincode
- **Google Maps Integration**: Precise location mapping and navigation

### 📱 Responsive Design
- **Mobile-First**: Optimized for all device sizes
- **Modern UI**: Clean, intuitive interface with dark/light mode
- **Accessibility**: WCAG compliant design principles
- **Performance**: Fast loading with optimized images and lazy loading

## 🛠️ Tech Stack

- **Frontend**: Next.js 15, React, TypeScript
- **Styling**: Tailwind CSS, Shadcn/ui Components
- **Backend**: Next.js API Routes, Appwrite Database
- **Authentication**: Appwrite Auth
- **Storage**: Appwrite Storage for image uploads
- **AI**: Google Gemini API for image analysis
- **Weather**: OpenWeatherMap API
- **Deployment**: Vercel

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Appwrite account and project
- Google Cloud Console project (for Gemini AI)
- OpenWeatherMap API account

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/[your-username]/citysync.git
   cd citysync
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   
   Create a `.env` file in the root directory:
   ```env
   # Appwrite Configuration
   NEXT_PUBLIC_APPWRITE_PROJECT_ID=your_project_id
   NEXT_PUBLIC_APPWRITE_ENDPOINT=https://[region].cloud.appwrite.io/v1
   APPWRITE_API_KEY=your_api_key
   NEXT_PUBLIC_DATABASE_ID=your_database_id
   NEXT_PUBLIC_TICKETS_COLLECTION_ID=tickets
   NEXT_PUBLIC_TICKET_PHOTOS_BUCKET_ID=your_bucket_id
   
   # AI & Weather APIs
   GEMINI_API_KEY=your_gemini_api_key
   GOOGLE_API_KEY=your_google_api_key
   OPENWEATHER_API_KEY=your_openweather_api_key
   ```

4. **Database Setup**
   
   Run the database migration script:
   ```bash
   node scripts/add-upvoting-feature.js
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

   Open [http://localhost:9002](http://localhost:9002) in your browser.

## 📁 Project Structure

```
citysync/
├── src/
│   ├── app/                    # Next.js 13+ app directory
│   │   ├── (admin)/           # Admin routes
│   │   ├── (public)/          # Public routes
│   │   └── api/               # API endpoints
│   ├── components/            # React components
│   │   ├── dashboard/         # Dashboard-specific components
│   │   ├── layout/           # Layout components
│   │   └── ui/               # Reusable UI components
│   ├── lib/                  # Utilities and configurations
│   └── hooks/                # Custom React hooks
├── scripts/                  # Database migration scripts
├── public/                   # Static assets
└── ...config files
```

## 🔧 API Endpoints

- `GET /api/location-data/[pincode]` - Fetch weather and location data
- `POST /api/analyze-issue` - AI-powered image analysis
- `GET /api/pincode/[pincode]` - Pincode validation and info

## 🤝 Contributing

We welcome contributions! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- **Appwrite** for backend infrastructure
- **Google Gemini AI** for image analysis
- **OpenWeatherMap** for weather data
- **Shadcn/ui** for beautiful UI components
- **Vercel** for seamless deployment

## 📞 Support

If you have any questions or need help, please open an issue or contact us at [technicalworld383@gmail.com](mailto:technicalworld383@gmail.com).

---

Made with ❤️ by [Shubham Kumar Singh](https://github.com/technicalworld383)
