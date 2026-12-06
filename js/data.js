// Mock data. Names, prices and order numbers match the Figma hi-fi screens.
const DB = {
  users: {
    customer: { phone: '03001234567', password: 'password1', name: 'Mahnoor Khan', city: 'Lahore',
                address: 'House 14, Street 6, Model Town, Lahore' },
    vendor:   { phone: '03111234567', password: 'password1', name: 'Rashid Ali', shop: 'Print House Lahore', vendorId: 'v1' }
  },
  products: [
    { id: 'tshirt', name: 'T-shirt', info: 'Cotton · S to XL · 5 colours', from: 950, popular: true },
    { id: 'mug', name: 'Mug', info: 'Ceramic · 11 oz · white or black', from: 550 },
    { id: 'hoodie', name: 'Hoodie', info: 'Fleece · S to XL · 4 colours', from: 2400 },
    { id: 'tote', name: 'Tote bag', info: 'Canvas · 38 × 42 cm', from: 650 },
    { id: 'cap', name: 'Cap', info: 'Cotton twill · one size', from: 700 },
    { id: 'notebook', name: 'Notebook', info: 'A5 · 120 pages · hard cover', from: 480 }
  ],
  occasions: ['All', 'Team', 'Birthday', 'Eid', 'Business', 'Sports', 'Family'],
  templates: [
    { id: 't1', name: 'Team Spirit', occ: 'Team', uses: 24, text: 'TEAM\nSPIRIT' },
    { id: 't2', name: 'Birthday Club', occ: 'Birthday', uses: 18, text: 'BIRTHDAY\nCLUB' },
    { id: 't3', name: 'Eid Greeting', occ: 'Eid', uses: 15, text: 'EID\nMUBARAK' },
    { id: 't4', name: 'Cricket Night', occ: 'Sports', uses: 12, text: 'CRICKET\nNIGHT' },
    { id: 't5', name: 'Startup Crew', occ: 'Business', uses: 9, text: 'STARTUP\nCREW' },
    { id: 't6', name: 'Family Reunion', occ: 'Family', uses: 7, text: 'FAMILY\nREUNION' }
  ],
  colours: [
    { name: 'White', hex: '#FFFFFF' }, { name: 'Midnight', hex: '#1B1B2F' }, { name: 'Indigo', hex: '#4338CA' },
    { name: 'Forest', hex: '#0F766E' }, { name: 'Red', hex: '#B42318' }
  ],
  sizes: ['S', 'M', 'L', 'XL'],
  vendors: [
    { id: 'v1', name: 'Print House Lahore', city: 'Lahore', km: 12, rating: 4.8, reviews: 126, days: 3, from: 1200, about: 'Family-run screen and DTF print shop since 2016. We print T-shirts, hoodies, mugs and tote bags for teams, cafés and events, with free colour matching on your first order.', ontime: 98, open: 'Open until 7:00 PM', thumb: 'tshirt',
      reviewsList: [['Ayesha K.', 5, 'Prints were sharp and the box arrived a day early.'], ['Usman T.', 4, 'Good fabric. Colours were a little darker than the preview.']] },
    { id: 'v2', name: 'Rangreza Prints', city: 'Faisalabad', km: 64, rating: 4.9, reviews: 88, days: 5, from: 1450, about: 'Mug and apparel printing with a colour-proof service.', ontime: 96, open: 'Open until 6:00 PM', thumb: 'mug', reviewsList: [['Sara M.', 5, 'Perfect mugs for our café.']] },
    { id: 'v3', name: 'Stitch & Stamp', city: 'Lahore', km: 12, rating: 4.6, reviews: 203, days: 4, from: 950, about: 'Low-cost team wear and hoodies.', ontime: 94, open: 'Open until 8:00 PM', thumb: 'hoodie', reviewsList: [['Hamza R.', 4, 'Good value for 25 pieces.']] },
    { id: 'v4', name: 'Karachi Tees Co.', city: 'Karachi', km: 1010, rating: 4.5, reviews: 61, days: 6, from: 890, about: 'Large runs and cap embroidery.', ontime: 91, open: 'Open until 9:00 PM', thumb: 'cap', reviewsList: [['Bilal A.', 4, 'Quick replies.']] }
  ],
  statusSteps: ['Placed', 'Accepted', 'In production', 'Ready', 'Shipped', 'Delivered'],
  // shared order store: customer orders and vendor orders are the same records
  orders: [
    { id: 'DD-10482', customer: 'Mahnoor Khan', mine: true, owner: '03001234567', product: 'T-shirt', colour: 'Midnight', size: 'M', qty: 2, vendor: 'v1', vendorName: 'Print House Lahore', total: 2550, status: 2, due: 'Sat, 12 Dec', placed: 'Today', pay: 'Paid online', design: 'Team Spirit', addr: 'House 14, Street 6, Model Town, Lahore' },
    { id: 'DD-10455', customer: 'Mahnoor Khan', mine: true, owner: '03001234567', product: 'Mug', colour: 'White', size: '-', qty: 4, vendor: 'v2', vendorName: 'Rangreza Prints', total: 2600, status: 5, due: 'Sat, 28 Nov', placed: '24 Nov', pay: 'Paid online', design: 'Birthday Club', addr: 'House 14, Street 6, Model Town, Lahore' },
    { id: 'DD-10431', customer: 'Mahnoor Khan', mine: true, owner: '03001234567', product: 'Tote bag', colour: 'Natural', size: '-', qty: 10, vendor: 'v3', vendorName: 'Stitch & Stamp', total: 6900, status: 5, due: 'Sat, 14 Nov', placed: '10 Nov', pay: 'Paid online', design: 'Eid Greeting', addr: 'House 14, Street 6, Model Town, Lahore' },
    { id: 'DD-10481', customer: 'Bilal Ahmed', mine: false, product: 'Mug', colour: 'White', size: '-', qty: 12, vendor: 'v1', vendorName: 'Print House Lahore', total: 6900, status: 0, due: 'Wed, 9 Dec', placed: '1 hour ago', pay: 'Cash on delivery', design: 'Café Roast logo', addr: 'Gulberg, Lahore' },
    { id: 'DD-10479', customer: 'Sana Iqbal', mine: false, product: 'Hoodie', colour: 'Forest', size: 'L', qty: 1, vendor: 'v1', vendorName: 'Print House Lahore', total: 2400, status: 0, due: 'Mon, 14 Dec', placed: 'Yesterday', pay: 'Paid online', design: 'Back print', addr: 'DHA, Lahore' },
    { id: 'DD-10477', customer: 'Hamza Raza', mine: false, product: 'Tote bag', colour: 'Natural', size: '-', qty: 25, vendor: 'v1', vendorName: 'Print House Lahore', total: 16900, status: 0, due: 'Thu, 17 Dec', placed: 'Yesterday', pay: 'Paid online', design: 'Both sides', addr: 'Johar Town, Lahore' },
    { id: 'DD-10471', customer: 'Ayesha Khalid', mine: false, product: 'Mug', colour: 'White', size: '-', qty: 6, vendor: 'v1', vendorName: 'Print House Lahore', total: 3300, status: 3, due: 'Fri, 11 Dec', placed: '3 days ago', pay: 'Paid online', design: 'Café', addr: 'Lahore' },
    { id: 'DD-10468', customer: 'Usman Tariq', mine: false, product: 'Hoodie', colour: 'Midnight', size: 'M', qty: 1, vendor: 'v1', vendorName: 'Print House Lahore', total: 2400, status: 4, due: 'Thu, 10 Dec', placed: '4 days ago', pay: 'Paid online', design: 'Crew', addr: 'Lahore' }
  ],
  saved: [['Team Spirit Tee', 'T-shirt · 1 week ago'], ['Birthday Club Mug', 'Mug · 2 weeks ago'], ['Eid Greeting Tote', 'Tote bag · 3 weeks ago']]
};
// Urdu labels for the main navigation and key titles. Anything missing falls back to English.
const UR = {
  'Design Studio': 'ڈیزائن اسٹوڈیو', 'Find a Vendor': 'وینڈر تلاش کریں', 'My Orders': 'میرے آرڈرز', 'My Account': 'میرا اکاؤنٹ',
  'New Orders': 'نئے آرڈرز', 'In Progress': 'جاری آرڈرز', 'Completed': 'مکمل', 'Help': 'مدد',
  'Welcome back': 'خوش آمدید', 'Log in': 'لاگ ان', 'Mobile number': 'موبائل نمبر', 'Password': 'پاس ورڈ', 'Show': 'دکھائیں', 'Hide': 'چھپائیں',
  'What do you want to make?': 'آپ کیا بنانا چاہتے ہیں؟', 'Start a design': 'ڈیزائن شروع کریں', 'Track my order': 'میرا آرڈر ٹریک کریں',
  'Approve design': 'ڈیزائن منظور کریں', 'Accept order': 'آرڈر قبول کریں', 'Log out': 'لاگ آؤٹ', 'Confirm order': 'آرڈر کی تصدیق کریں',
  'Pick a template': 'ٹیمپلیٹ چنیں', 'Check your design': 'اپنا ڈیزائن دیکھیں', 'Order placed!': 'آرڈر ہو گیا!'
};
