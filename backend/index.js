const express = require('express');
const mysql = require('mysql');
const cors = require('cors');
const multer = require('multer');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors()); // Enable CORS for all routes
app.use(express.json()); // To parse JSON body requests
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); // Serve static files from uploads

// MySQL connection
const con = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'nabi'
});

con.connect(err => {
    if (err) throw err;
    console.log('Connected to MySQL');
});

// Multer setup for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, file.originalname);
    }
});
const upload = multer({ storage });

// Endpoints

// Insert Repoter
app.post('/news', (req, res) => {
    const { username: ReporterName, useremail: email, userpassword: password } = req.body;
    con.query("INSERT INTO news (ReporterName, email, password) VALUES (?, ?, ?)", [ReporterName, email, password], (err) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Error inserting data');
        }
        res.send('Inserted successfully');
    });
});
//register insert
app.post("/register", (req, res) => {
  const { username, userpassword, useremail, usermobile } = req.body;
  const status = "active"; // Or however you want to determine this

  console.log("Received registration data:", req.body); // Debug log

  con.query(
    "SELECT * FROM people WHERE email = ?",
    [useremail],
    (err, result) => {
      if (err) {
        console.error("Database error:", err);
        return res.status(500).send({ success: false, error: "Server error" });
      }

      if (result.length > 0) {
        return res
          .status(400)
          .send({ success: false, error: "Email already exists" });
      }

      con.query(
        "INSERT INTO people (name, email, password, mobile, status) VALUES (?, ?, ?, ?, ?)",
        [username, useremail, userpassword, usermobile, status],
        (err, result) => {
          if (err) {
            console.error("Insertion error:", err);
            return res
              .status(500)
              .send({ success: false, error: "Failed to insert user" });
          }

          res.send({ success: true, message: "User added successfully" });
        }
      );
    }
  );
});
// Register Endpoint
app.post('/register', (req, res) => {
  const { username, userpassword, useremail, usermobile } = req.body;

  // Check if user already exists
  con.query("SELECT * FROM people WHERE email = ?", [useremail], (err, result) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ success: false, message: "Server error" });
    }

    if (result.length > 0) {
      return res.status(400).json({ success: false, message: 'User already exists.' });
    }

    // Add new user to the database
    con.query("INSERT INTO people (name, password, email, mobile, status, is_subscribed) VALUES (?, ?, ?, ?, 1, FALSE)", 
      [username, userpassword, useremail, usermobile], 
      (err) => {
        if (err) {
          console.error("Error during registration:", err);
          return res.status(500).json({ success: false, message: 'Error during registration.' });
        }
        res.json({ success: true, message: 'Registered successfully' });
      });
  });
});

// Login Endpoint
app.post('/login', (req, res) => {
  const { useremail, userpassword } = req.body;

  // Check if email exists in the database
  con.query("SELECT * FROM people WHERE email = ?", [useremail], (err, result) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).send({ success: false, error: "Server error" });
    }

    if (result.length === 0) {
      return res.status(400).send({ success: false, error: "Email does not exist" });
    }

    const user = result[0];
    if (user.password !== userpassword) {
      return res.status(400).send({ success: false, error: "Incorrect password" });
    }

    // Successful login
    console.log("User data:", user);
    res.send({
      success: true,
      message: "Logged in successfully",
      username: user.name,
    });
  });
});

// Subscribe Endpoint
app.post('/subscribe', (req, res) => {
  const { username } = req.body;

  if (!username) {
    return res.status(400).json({ success: false, message: 'Username required' });
  }

  // Update subscription status
  const query = 'UPDATE people SET is_subscribed = TRUE WHERE name = ?';
  
  con.query(query, [username], (err, result) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Subscription failed.' });
    }
    res.json({ success: true, message: 'Subscribed successfully.' });
  });
});

// Unsubscribe Endpoint
app.post('/unsubscribe', (req, res) => {
  const { username } = req.body;

  if (!username) {
    return res.status(400).json({ success: false, message: 'Username required' });
  }

  // Update subscription status
  const query = 'UPDATE people SET is_subscribed = FALSE WHERE name = ?';
  
  con.query(query, [username], (err, result) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Unsubscription failed.' });
    }
    res.json({ success: true, message: 'Unsubscribed successfully.' });
  });
});

// Check Subscription Status Endpoint
app.get('/subscription-status/:username', (req, res) => {
  const { username } = req.params;

  // Check if email exists in the database
  con.query("SELECT is_subscribed FROM people WHERE name = ?", [username], (err, result) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).send({ success: false, error: "Server error" });
    }

    if (result.length === 0) {
      return res.status(400).send({ success: false, error: "Username does not exist" });
    }

    const isSubscribed = result[0].is_subscribed; // Check subscription status
    res.json({ success: true, isSubscribed });
  });
});

 // insert Advertsement
 app.post("/ad", upload.single("file"), (req, res) => {
  const name = req.body.name;

  const date = req.body.date;
  const img = req.file ? "uploads/" + req.file.filename : null;
  const imgname = req.file ? req.file.originalname : null;

  
con.query(
  "INSERT INTO ad(name, date, images, imagesname) VALUES(?, ?, ?, ?)",
  [name, date, img, imgname],
  (err, result) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).send(err);
    } else {
      res.send("Inserted successfully");
    }
  }
);
});
// insert banner
app.post("/banner", upload.single("file"), (req, res) => {
  const name = req.body.name;

  const date = req.body.date;
  const img = req.file ? "uploads/" + req.file.filename : null;
  const imgname = req.file ? req.file.originalname : null;

  
con.query(
  "INSERT INTO banner(name, date, images, imagesname) VALUES(?, ?, ?, ?)",
  [name, date, img, imgname],
  (err, result) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).send(err);
    } else {
      res.send("Inserted successfully");
    }
  }
);
});
// View all reporter
app.get('/viewtable', (req, res) => {
    con.query("SELECT * FROM news", (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Error fetching data');
        }
        res.json(rows);
    });
});

// Delete news by ReporterNo
app.delete('/delete/:ReporterNo', (req, res) => {
    const ReporterNo = req.params.ReporterNo;
    console.log('Deleting ReporterNo:', ReporterNo);

    con.query('DELETE FROM news WHERE ReporterNo = ?', [ReporterNo], (err, result) => {
        if (err) {
            console.error('Error deleting data:', err);
            return res.status(500).send('Error deleting data');
        }
        if (result.affectedRows === 0) {
            return res.status(404).send('Reporter not found');
        }
        res.status(200).send('Deleted successfully');
    });
});

// Register news with file upload
app.post("/dailynews", upload.single("file"), (req, res) => {
    const title = req.body.title;
    const content = req.body.content;
    const district = req.body.city;
    const date = req.body.date;
    const img = req.file ? "uploads/" + req.file.filename : null;
    const imgname = req.file ? req.file.originalname : null;
  
    
  con.query(
    "INSERT INTO dailynews(title, content, city, date, images, imagesname) VALUES(?, ?, ?, ?, ?, ?)",
    [title, content, district, date, img, imgname],
    (err, result) => {
      if (err) {
        console.error("Database error:", err);
        return res.status(500).send(err);
      } else {
        res.send("Inserted successfully");
      }
    }
  );
});
//insert world news
app.post("/world", upload.single("file"), (req, res) => {
    const title = req.body.title;
    const content = req.body.content;
    const district = req.body.city;
    const date = req.body.date;
    const img = req.file ? "uploads/" + req.file.filename : null;
    const imgname = req.file ? req.file.originalname : null;
  
    
  con.query(
    "INSERT INTO world(title, content, city, date, images, imagesname) VALUES(?, ?, ?, ?, ?, ?)",
    [title, content, district, date, img, imgname],
    (err, result) => {
      if (err) {
        console.error("Database error:", err);
        return res.status(500).send(err);
      } else {
        res.send("Inserted successfully");
      }
    }
  );
});
// insert election news
app.post("/election", upload.single("file"), (req, res) => {
    const title = req.body.title;
    const content = req.body.content;
    const district = req.body.city;
    const date = req.body.date;
    const img = req.file ? "uploads/" + req.file.filename : null;
    const imgname = req.file ? req.file.originalname : null;
  
    
  con.query(
    "INSERT INTO election(title, content, city, date, images, imagesname) VALUES(?, ?, ?, ?, ?, ?)",
    [title, content, district, date, img, imgname],
    (err, result) => {
      if (err) {
        console.error("Database error:", err);
        return res.status(500).send(err);
      } else {
        res.send("Inserted successfully");
      }
    }
  );
});
//insert  technology news
app.post("/technology", upload.single("file"), (req, res) => {
    const title = req.body.title;
    const content = req.body.content;
    const district = req.body.city; // 'city' is passed as 'district'
    const date = req.body.date;
    const img = req.file ? "uploads/" + req.file.filename : null;
    const imgname = req.file ? req.file.originalname : null;
  
    // Inserting into the technology table
    con.query(
      "INSERT INTO technology(title, content, city, date, images, imagesname) VALUES(?, ?, ?, ?, ?, ?)",
      [title, content, district, date, img, imgname],
      (err, result) => {
        if (err) {
          console.error("Database error:", err);
          return res.status(500).send(err);
        } else {
          res.send("Inserted successfully");
        }
      }
    );
  });
  

// insert sports news
app.post("/sports", upload.single("file"), (req, res) => {
    const title = req.body.title;
    const content = req.body.content;
    const district = req.body.city; // 'city' is passed as 'district'
    const date = req.body.date;
    const img = req.file ? "uploads/" + req.file.filename : null;
    const imgname = req.file ? req.file.originalname : null;
  
    // Inserting into the sports table
    con.query(
      "INSERT INTO sports (title, content, city, date, images, imagesname) VALUES(?, ?, ?, ?, ?, ?)",
      [title, content, district, date, img, imgname],
      (err, result) => {
        if (err) {
          console.error("Database error:", err);
          return res.status(500).send(err);
        } else {
          res.send("Inserted successfully");
        }
      }
    );
  });
  
// insert entertainment news
app.post("/entertainment", upload.single("file"), (req, res) => {
  const title = req.body.title;
  const content = req.body.content;
  const district = req.body.city; // 'city' is passed as 'district'
  const date = req.body.date;
  const img = req.file ? "uploads/" + req.file.filename : null;
  const imgname = req.file ? req.file.originalname : null;

  // Inserting into the sports table
  con.query(
    "INSERT INTO entertainment (title, content, city, date, images, imagesname) VALUES(?, ?, ?, ?, ?, ?)",
    [title, content, district, date, img, imgname],
    (err, result) => {
      if (err) {
        console.error("Database error:", err);
        return res.status(500).send(err);
      } else {
        res.send("Inserted successfully");
      }
    }
  );
});

// insert bussiness news
app.post("/business", upload.single("file"), (req, res) => {
  const title = req.body.title;
  const content = req.body.content;
  const district = req.body.city; // 'city' is passed as 'district'
  const date = req.body.date;
  const img = req.file ? "uploads/" + req.file.filename : null;
  const imgname = req.file ? req.file.originalname : null;

  // Inserting into the sports table
  con.query(
    "INSERT INTO business (title, content, city, date, images, imagesname) VALUES(?, ?, ?, ?, ?, ?)",
    [title, content, district, date, img, imgname],
    (err, result) => {
      if (err) {
        console.error("Database error:", err);
        return res.status(500).send(err);
      } else {
        res.send("Inserted successfully");
      }
    }
  );
});

//insert videos
app.post('/videos', upload.single('video'), (req, res) => {
  const videoPath = req.file.path;
  const { title, city, date } = req.body; // Destructure additional fields
  const videosname = req.file ? req.file.originalname : null;

  // Store video details in the database
  const sql = 'INSERT INTO videos (title, city, date, videos, videosname) VALUES (?, ?, ?, ?, ?)';
  con.query(sql, [title, city, date, videoPath, videosname], (err, result) => {
    if (err) {
      return res.status(500).send(err);
    }
    res.status(200).send({ message: 'Video uploaded successfully!', videoPath });
  });
});







// Delete dailynews by title
app.delete('/deletenews/:title', (req, res) => {
    const title = req.params.title;
    console.log('Deleting title:', title);

    con.query('DELETE FROM dailynews WHERE title = ?', [title], (err, result) => {
        if (err) {
            console.error('Error deleting data:', err);
            return res.status(500).send('Error deleting data');
        }
        if (result.affectedRows === 0) {
            return res.status(404).send('News not found');
        }
        res.status(200).send('Deleted successfully');
    });
});

// Delete worldnews 
app.delete('/deleteworld/:title', (req, res) => {
    const title = req.params.title;
    console.log('Deleting title:', title);

    con.query('DELETE FROM world WHERE title = ?', [title], (err, result) => {
        if (err) {
            console.error('Error deleting data:', err);
            return res.status(500).send('Error deleting data');
        }
        if (result.affectedRows === 0) {
            return res.status(404).send('News not found');
        }
        res.status(200).send('Deleted successfully');
    });
});

//Delete election
app.delete('/deleteelection/:title', (req, res) => {
    const title = req.params.title;
    console.log('Deleting title:', title);

    con.query('DELETE FROM election WHERE title = ?', [title], (err, result) => {
        if (err) {
            console.error('Error deleting data:', err);
            return res.status(500).send('Error deleting data');
        }
        if (result.affectedRows === 0) {
            return res.status(404).send('News not found');
        }
        res.status(200).send('Deleted successfully');
    });
});
//delete technology
app.delete('/deletetechnology/:title', (req, res) => {
    const title = req.params.title;
    console.log('Deleting title:', title);

    con.query('DELETE FROM technology WHERE title = ?', [title], (err, result) => {
        if (err) {
            console.error('Error deleting data:', err);
            return res.status(500).send('Error deleting data');
        }
        if (result.affectedRows === 0) {
            return res.status(404).send('News not found');
        }
        res.status(200).send('Deleted successfully');
    });
})
// Delete sports
app.delete('/deletesports/:title', (req, res) => {
    const title = req.params.title;
    console.log('Deleting title:', title);

    con.query('DELETE FROM sports WHERE title = ?', [title], (err, result) => {
        if (err) {
            console.error('Error deleting data:', err);
            return res.status(500).send('Error deleting data');
        }
        if (result.affectedRows === 0) {
            return res.status(404).send('News not found');
        }
        res.status(200).send('Deleted successfully');
    });
});

// Get all indianews entries
app.get('/newstable/', (req, res) => {
    con.query("SELECT * FROM dailynews", (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Error fetching data');
        }
        res.json(rows);
    });
});




// Get all worldnews entries
app.get('/worldnews/', (req, res) => {
    con.query("SELECT * FROM world", (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Error fetching data');
        }
        res.json(rows);
    });
});
// Get all election news
app.get('/electionnews/', (req, res) => {
    con.query("SELECT * FROM  election", (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Error fetching data');
        }
        res.json(rows);
    });
});

// get all technology news
app.get('/technologynews/', (req, res) => {
    con.query("SELECT * FROM  technology", (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Error fetching data');
        }
        res.json(rows);
    });
});

// get all sports news 
app.get('/sportsnews/', (req, res) => {
    con.query("SELECT * FROM  sports", (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Error fetching data');
        }
        res.json(rows);
    });
});

// get all entertainment news  
app.get('/entertainmentnews/', (req, res) => {
  con.query("SELECT * FROM  entertainment", (err, rows) => {
      if (err) {
          console.error(err);
          return res.status(500).send('Error fetching data');
      }
      res.json(rows);
  });
});

// get all  business news
app.get('/businessnews/', (req, res) => {
  con.query("SELECT * FROM  business", (err, rows) => {
      if (err) {
          console.error(err);
          return res.status(500).send('Error fetching data');
      }
      res.json(rows);
  });
});


// Get all Indian news entries with optional search
app.get('/newstable/', (req, res) => {
  const searchQuery = req.query.query ? req.query.query.toLowerCase() : '';
  const sql = searchQuery ? 
      "SELECT * FROM dailynews WHERE LOWER(title) LIKE ? OR LOWER(content) LIKE ?" : 
      "SELECT * FROM dailynews";

  const params = searchQuery ? [`%${searchQuery}%`, `%${searchQuery}%`] : [];

  con.query(sql, params, (err, rows) => {
      if (err) {
          console.error(err);
          return res.status(500).send('Error fetching data');
      }
      res.json(rows);
  });
});

// Get all world news entries with optional search
app.get('/worldnews/', (req, res) => {
  const searchQuery = req.query.query ? req.query.query.toLowerCase() : '';
  const sql = searchQuery ? 
      "SELECT * FROM world WHERE LOWER(title) LIKE ? OR LOWER(content) LIKE ?" : 
      "SELECT * FROM world";

  const params = searchQuery ? [`%${searchQuery}%`, `%${searchQuery}%`] : [];

  con.query(sql, params, (err, rows) => {
      if (err) {
          console.error(err);
          return res.status(500).send('Error fetching data');
      }
      res.json(rows);
  });
});

// Get all election news with optional search
app.get('/electionnews/', (req, res) => {
  const searchQuery = req.query.query ? req.query.query.toLowerCase() : '';
  const sql = searchQuery ? 
      "SELECT * FROM election WHERE LOWER(title) LIKE ? OR LOWER(content) LIKE ?" : 
      "SELECT * FROM election";

  const params = searchQuery ? [`%${searchQuery}%`, `%${searchQuery}%`] : [];

  con.query(sql, params, (err, rows) => {
      if (err) {
          console.error(err);
          return res.status(500).send('Error fetching data');
      }
      res.json(rows);
  });
});

// Get all technology news with optional search
app.get('/technologynews/', (req, res) => {
  const searchQuery = req.query.query ? req.query.query.toLowerCase() : '';
  const sql = searchQuery ? 
      "SELECT * FROM technology WHERE LOWER(title) LIKE ? OR LOWER(content) LIKE ?" : 
      "SELECT * FROM technology";

  const params = searchQuery ? [`%${searchQuery}%`, `%${searchQuery}%`] : [];

  con.query(sql, params, (err, rows) => {
      if (err) {
          console.error(err);
          return res.status(500).send('Error fetching data');
      }
      res.json(rows);
  });
});

// Get all sports news with optional search
app.get('/sportsnews/', (req, res) => {
  const searchQuery = req.query.query ? req.query.query.toLowerCase() : '';
  const sql = searchQuery ? 
      "SELECT * FROM sports WHERE LOWER(title) LIKE ? OR LOWER(content) LIKE ?" : 
      "SELECT * FROM sports";

  const params = searchQuery ? [`%${searchQuery}%`, `%${searchQuery}%`] : [];

  con.query(sql, params, (err, rows) => {
      if (err) {
          console.error(err);
          return res.status(500).send('Error fetching data');
      }
      res.json(rows);
  });
});

// Get all entertainment news with optional search
app.get('/entertainmentnews/', (req, res) => {
  const searchQuery = req.query.query ? req.query.query.toLowerCase() : '';
  const sql = searchQuery ? 
      "SELECT * FROM entertainment WHERE LOWER(title) LIKE ? OR LOWER(content) LIKE ?" : 
      "SELECT * FROM entertainment";

  const params = searchQuery ? [`%${searchQuery}%`, `%${searchQuery}%`] : [];

  con.query(sql, params, (err, rows) => {
      if (err) {
          console.error(err);
          return res.status(500).send('Error fetching data');
      }
      res.json(rows);
  });
});

// Get all business news with optional search
app.get('/businessnews/', (req, res) => {
  const searchQuery = req.query.query ? req.query.query.toLowerCase() : '';
  const sql = searchQuery ? 
      "SELECT * FROM business WHERE LOWER(title) LIKE ? OR LOWER(content) LIKE ?" : 
      "SELECT * FROM business";

  const params = searchQuery ? [`%${searchQuery}%`, `%${searchQuery}%`] : [];

  con.query(sql, params, (err, rows) => {
      if (err) {
          console.error(err);
          return res.status(500).send('Error fetching data');
      }
      res.json(rows);
  });
});



// get all videos
app.get('/videonews/', (req, res) => {
  con.query("SELECT * FROM  videos", (err, rows) => {
      if (err) {
          console.error(err);
          return res.status(500).send('Error fetching data');
      }
      res.json(rows);
  });
});

// get advertisement
app.get('/adhere/', (req, res) => {
  con.query("SELECT * FROM ad", (err, rows) => {
      if (err) {
          console.error(err);
          return res.status(500).send('Error fetching data');
      }
      res.json(rows);
  });
});
// get banner
app.get('/bannerhere/', (req, res) => {
  con.query("SELECT * FROM banner", (err, rows) => {
      if (err) {
          console.error(err);
          return res.status(500).send('Error fetching data');
      }
      res.json(rows);
  });
});
// Insert district
app.post('/district', (req, res) => {
    const { userdistirct: districtname, usercode: code, usertaluk: taluk } = req.body;
    con.query("INSERT INTO district (districtname, code, taluk) VALUES (?, ?, ?)", [districtname, code, taluk], (err) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Error inserting data');
        }
        res.send('Inserted successfully');
    });
});

// Get all districts
app.get('/district', (req, res) => {
    con.query("SELECT * FROM district", (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Error fetching data');
        }
        res.json(rows);
    });
});

// Delete district
app.delete('/deletedistrict/:districtname', (req, res) => {
    const districtname = req.params.districtname;
    console.log('Deleting districtname:', districtname);

    con.query('DELETE FROM district WHERE districtname = ?', [districtname], (err, result) => {
        if (err) {
            console.error('Error deleting data:', err);
            return res.status(500).send('Error deleting data');
        }
        if (result.affectedRows === 0) {
            return res.status(404).send('District not found');
        }
        res.status(200).send('Deleted successfully');
    });
});
// search query
app.get('/search', (req, res) => {
    const query = req.query.query.toLowerCase(); // Get search term and convert to lowercase for case-insensitive search
    const filteredNews = news.filter(
      (item) => 
        item.title.toLowerCase().includes(query) || 
        item.content.toLowerCase().includes(query)
    );
    
    res.json(filteredNews); // Return the filtered news
  });
  

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
