# Shopping List Web App

A modern shopping list application with cloud sync, multiple lists, and user authentication.

## Features

- User authentication (sign up/login)
- Multiple shopping lists
- Add items with quantity, category, and notes
- Check off completed items
- Cloud sync across devices
- Real-time updates
- Responsive design

## Tech Stack

- Frontend: Vanilla HTML, CSS, JavaScript
- Backend: Supabase (PostgreSQL database + Authentication)
- Hosting: Vercel

## Setup Instructions

### 1. Set up Supabase

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Create a new project (note down the password)
3. Wait for the project to be fully set up (takes 1-2 minutes)

#### Create Database Tables

Go to the SQL Editor in your Supabase dashboard and run the following SQL:

```sql
-- Create lists table
CREATE TABLE lists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    item_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create items table
CREATE TABLE items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    list_id UUID NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    quantity TEXT,
    category TEXT,
    notes TEXT,
    completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;

-- Create policies for lists table
CREATE POLICY "Users can view their own lists"
    ON lists FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own lists"
    ON lists FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own lists"
    ON lists FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own lists"
    ON lists FOR DELETE
    USING (auth.uid() = user_id);

-- Create policies for items table
CREATE POLICY "Users can view items in their lists"
    ON items FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM lists
        WHERE lists.id = items.list_id
        AND lists.user_id = auth.uid()
    ));

CREATE POLICY "Users can insert items in their lists"
    ON items FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM lists
        WHERE lists.id = items.list_id
        AND lists.user_id = auth.uid()
    ));

CREATE POLICY "Users can update items in their lists"
    ON items FOR UPDATE
    USING (EXISTS (
        SELECT 1 FROM lists
        WHERE lists.id = items.list_id
        AND lists.user_id = auth.uid()
    ));

CREATE POLICY "Users can delete items in their lists"
    ON items FOR DELETE
    USING (EXISTS (
        SELECT 1 FROM lists
        WHERE lists.id = items.list_id
        AND lists.user_id = auth.uid()
    ));

-- Create indexes for better performance
CREATE INDEX idx_lists_user_id ON lists(user_id);
CREATE INDEX idx_items_list_id ON items(list_id);
```

#### Get Your Supabase Credentials

1. In your Supabase dashboard, go to Settings > API
2. Copy your project URL (something like `https://xxxxx.supabase.co`)
3. Copy your anon/public key (starts with `eyJ...`)

#### Update the App Configuration

Edit `public/app.js` and replace the placeholder values:

```javascript
const SUPABASE_URL = 'YOUR_SUPABASE_URL'; // Replace with your project URL
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY'; // Replace with your anon key
```

### 2. Test Locally (Optional)

Install dependencies:
```bash
npm install
```

To test locally, you can use any static file server. For example:
```bash
npx serve public
```

Or if you have Python:
```bash
cd public
python3 -m http.server 8000
```

Visit `http://localhost:8000` in your browser.

### 3. Deploy to Vercel

#### Option A: Using Vercel CLI (Recommended)

1. Install Vercel CLI:
```bash
npm install -g vercel
```

2. Login to Vercel:
```bash
vercel login
```

3. Deploy:
```bash
vercel
```

Follow the prompts:
- Set up and deploy? Yes
- Which scope? Select your account
- Link to existing project? No
- Project name? (default is fine or choose your own)
- In which directory is your code located? ./
- Want to override settings? No

4. Deploy to production:
```bash
vercel --prod
```

#### Option B: Using Vercel Dashboard

1. Go to [vercel.com](https://vercel.com) and sign up/login
2. Click "Add New..." > "Project"
3. Import your Git repository (push your code to GitHub first)
4. Vercel will auto-detect the settings
5. Click "Deploy"

### 4. Configure Email (Optional)

By default, Supabase sends confirmation emails. To customize:

1. Go to Authentication > Email Templates in Supabase dashboard
2. Customize the templates as needed
3. For production, configure a custom SMTP provider in Settings > Auth

## Usage

1. Sign up with your email and password
2. Check your email for confirmation (if email confirmation is enabled)
3. Log in to the app
4. Create your first shopping list
5. Add items with details (quantity, category, notes)
6. Check off items as you shop
7. Access your lists from any device by logging in

## Project Structure

```
shopapp/
├── public/
│   ├── index.html      # Main HTML file
│   ├── styles.css      # Styles
│   └── app.js          # Frontend JavaScript
├── package.json        # Dependencies
├── vercel.json         # Vercel configuration
└── README.md           # This file
```

## Security Notes

- Row Level Security (RLS) ensures users can only access their own data
- Authentication is handled by Supabase
- Never commit your Supabase credentials to version control
- For production, consider using environment variables for credentials

## Troubleshooting

### Can't sign up
- Check that you've run the SQL schema in Supabase
- Verify Row Level Security policies are enabled
- Check browser console for errors

### Items not showing
- Verify the RLS policies are correctly set up
- Check that you're logged in with the correct account
- Look at browser console for errors

### Deployment issues
- Make sure vercel.json is in the root directory
- Verify all files are in the correct locations
- Check Vercel deployment logs for specific errors

## Future Enhancements

- Share lists with other users
- Sorting and filtering items
- Bulk operations
- Export/import lists
- Mobile app version
- Offline mode with local storage fallback

## License

MIT
