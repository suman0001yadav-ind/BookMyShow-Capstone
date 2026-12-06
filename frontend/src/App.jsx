
import { useEffect, useState } from "react";
import API from "./services/api";
import socket from "./services/socket";
import AdminDashboard from "./AdminDashboard";

import {
  Search,
  MapPin,
  ChevronDown,
  ArrowRight,
  Menu,
  X,
  CheckCircle,
  User,
  LogOut,
  Lock,
  Mail,
} from "lucide-react";

import "./App.css";

const seatRows = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];

// LIVE HERO SLIDES
const heroSlides = [
  {
    title: "Discover the best entertainment",
    subtitle: "Book tickets for movies, events, plays and more.",
    tag: "YOUR ENTERTAINMENT DESTINATION",
    image:
      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=2000&q=85",
  },
  {
    title: "Lights. Camera. Action.",
    subtitle: "Experience blockbuster movies on the big screen.",
    tag: "THE MOVIE EXPERIENCE",
    image:
      "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=2000&q=85",
  },
  {
    title: "Make every moment memorable",
    subtitle: "Explore concerts, live shows and exciting events.",
    tag: "LIVE THE EXPERIENCE",
    image:
      "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=2000&q=85",
  },
];

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
};

function App() {
  // MOVIES
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // SHOWS AND BOOKING
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [shows, setShows] = useState([]);
  const [showLoading, setShowLoading] = useState(false);
  const [showError, setShowError] = useState("");
  const [selectedShow, setSelectedShow] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [unavailableSeats, setUnavailableSeats] = useState([]);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingMessage, setBookingMessage] = useState("");
  const [bookingError, setBookingError] = useState("");

  // HOMEPAGE
  const [searchQuery, setSearchQuery] = useState("");
  const [showAllMovies, setShowAllMovies] = useState(false);
  const [movieCategory, setMovieCategory] = useState("all");
  const [selectedSport, setSelectedSport] = useState("");
  const [showAllEvents, setShowAllEvents] = useState(false);

  // LIVE HERO CAROUSEL
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);

  useEffect(() => {
    const heroInterval = setInterval(() => {
      setActiveHeroSlide((previous) => {
        return (previous + 1) % heroSlides.length;
      });
    }, 6000);

    return () => clearInterval(heroInterval);
  }, []);

  // AUTHENTICATION
  const [showLogin, setShowLogin] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [showAdminDashboard, setShowAdminDashboard] = useState(false);

  // MY BOOKINGS
  const [showMyBookings, setShowMyBookings] = useState(false);
  const [myBookings, setMyBookings] = useState([]);
  const [myBookingsLoading, setMyBookingsLoading] = useState(false);
  const [myBookingsError, setMyBookingsError] = useState("");
  const [cancellingBookingId, setCancellingBookingId] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [authToken, setAuthToken] = useState(
    () => localStorage.getItem("bookmyshow_token") || ""
  );

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("bookmyshow_user") || "null"
      );
    } catch {
      return null;
    }
  });

  // FETCH MOVIES
  useEffect(() => {
    const fetchMovies = async () => {
      try {
        setLoading(true);

        const response = await API.get("/movies");

        setMovies(response.data.movies || []);
        setError("");
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load movies. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMovies();
  }, []);

  // FETCH BOOKED SEATS FOR A SHOW
  const fetchBookedSeats = async (showId) => {
    try {
      const response = await API.get(
        `/bookings/show/${showId}/booked-seats`
      );

      const bookedSeats = response.data.bookedSeats || [];

      setUnavailableSeats(bookedSeats);

      console.log("Booked seats fetched:", bookedSeats);

      return bookedSeats;
    } catch (err) {
      console.error(
        "Unable to fetch booked seats:",
        err.response?.data || err.message
      );

      setUnavailableSeats([]);

      setBookingError(
        err.response?.data?.message ||
          "Unable to load booked seats. Please try again."
      );

      return [];
    }
  };

  // SELECT SHOW AND LOAD BOOKED SEATS
  const handleSelectShow = async (show) => {
    setSelectedShow(show);
    setSelectedSeats([]);
    setUnavailableSeats([]);

    setBookingMessage("");
    setBookingError("");

    await fetchBookedSeats(show._id);
  };

  // SOCKET.IO: REAL-TIME SEAT UPDATES
  useEffect(() => {
    const handleSeatsUpdated = (data) => {
      if (!selectedShow?._id || !data?.showId) return;

      if (String(data.showId) !== String(selectedShow._id)) {
        return;
      }

      const updatedSeats = Array.isArray(data.seats)
        ? data.seats
        : [];

      if (data.action === "reserved") {
        setUnavailableSeats((previousSeats) =>
          [...new Set([...previousSeats, ...updatedSeats])]
        );

        setSelectedSeats((previousSeats) =>
          previousSeats.filter(
            (seat) => !updatedSeats.includes(seat)
          )
        );
      }

      if (data.action === "released") {
        setUnavailableSeats((previousSeats) =>
          previousSeats.filter(
            (seat) => !updatedSeats.includes(seat)
          )
        );
      }

      if (typeof data.availableSeats === "number") {
        setSelectedShow((previousShow) =>
          previousShow
            ? {
                ...previousShow,
                availableSeats: data.availableSeats,
              }
            : previousShow
        );

        setShows((previousShows) =>
          previousShows.map((show) =>
            String(show._id) === String(data.showId)
              ? {
                  ...show,
                  availableSeats: data.availableSeats,
                }
              : show
          )
        );
      }

      console.log("Live seat update received:", data);
    };

    socket.on("seatsUpdated", handleSeatsUpdated);

    return () => {
      socket.off("seatsUpdated", handleSeatsUpdated);
    };
  }, [selectedShow?._id]);

  // SAVE USER SESSION
  const saveUserSession = (data) => {
    const token = data.token;
    const user = data.user;

    if (!token) {
      throw new Error("Authentication token was not received.");
    }

    localStorage.setItem("bookmyshow_token", token);

    if (user) {
      localStorage.setItem("bookmyshow_user", JSON.stringify(user));
      setCurrentUser(user);
    }

    localStorage.setItem(
      "bookmyshow_user_email",
      user?.email || email
    );

    setAuthToken(token);
    setShowLogin(false);
    setShowAccountMenu(false);

    setName("");
    setEmail("");
    setPassword("");
    setLoginError("");
  };

  // GITHUB OAUTH CALLBACK
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const githubStatus = params.get("github");

    if (!githubStatus) return;

    // Remove OAuth query parameters from browser URL.
    window.history.replaceState(
      {},
      document.title,
      window.location.pathname
    );

    const completeGitHubLogin = async () => {
      if (githubStatus === "error") {
        setLoginError(
          params.get("reason") ||
            "GitHub login failed. Please try again."
        );

        setShowLogin(true);
        return;
      }

      if (githubStatus === "success") {
        try {
          setLoginLoading(true);

          const response = await API.get("/auth/github/session");

          saveUserSession(response.data);
        } catch (err) {
          setLoginError(
            err.response?.data?.message ||
              "Unable to complete GitHub login. Please try again."
          );

          setShowLogin(true);
        } finally {
          setLoginLoading(false);
        }
      }
    };

    completeGitHubLogin();
  }, []);

  // LOGIN
  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      setLoginLoading(true);
      setLoginError("");

      const response = await API.post(
        "/auth/login",
        { email, password },
        { timeout: 12000 }
      );

      saveUserSession(response.data);
    } catch (err) {
      setLoginError(
        err.response?.data?.message ||
          err.message ||
          "Login failed. Please try again."
      );
    } finally {
      setLoginLoading(false);
    }
  };

  // REGISTER
  const handleRegister = async (e) => {
    e.preventDefault();

    try {
      setLoginLoading(true);
      setLoginError("");

      const response = await API.post(
        "/auth/register",
        { name, email, password },
        { timeout: 12000 }
      );

      saveUserSession(response.data);
    } catch (err) {
      setLoginError(
        err.response?.data?.message ||
          err.message ||
          "Registration failed. Please try again."
      );
    } finally {
      setLoginLoading(false);
    }
  };

  // GITHUB LOGIN
  const handleGitHubLogin = () => {
    setLoginError("");

    window.location.href =
      "http://localhost:5000/api/auth/github";
  };

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("bookmyshow_token");
    localStorage.removeItem("bookmyshow_user");
    localStorage.removeItem("bookmyshow_user_email");

    setAuthToken("");
    setCurrentUser(null);
    setShowAccountMenu(false);

    setSelectedSeats([]);
    setBookingMessage("");
    setBookingError("");

    setShowLogin(false);
    setShowMyBookings(false);
    setMyBookings([]);
    setLoginError("");
  };

  // OPEN LOGIN
  const openLogin = () => {
    setAuthMode("login");
    setLoginError("");
    setShowAccountMenu(false);
    setShowLogin(true);
  };

  // SWITCH AUTH MODE
  const switchAuthMode = (mode) => {
    setAuthMode(mode);
    setLoginError("");
    setName("");
    setPassword("");
  };

  // FETCH SHOWS FOR SELECTED MOVIE
  const handleBookTickets = async (movie) => {
    try {
      setSelectedMovie(movie);
      setSelectedShow(null);
      setSelectedSeats([]);
      setUnavailableSeats([]);

      setBookingMessage("");
      setBookingError("");
      setShowError("");
      setShowLoading(true);

      const response = await API.get("/shows");
      const allShows = response.data.shows || [];

      const movieShows = allShows.filter((show) => {
        const showMovieId = show.movie?._id || show.movie;

        return String(showMovieId) === String(movie._id);
      });

      const uniqueShows = Array.from(
        new Map(
          movieShows.map((show) => {
            const movieId = show.movie?._id || show.movie || "";
            const theatreId = show.theatre?._id || show.theatre || "";

            const showDate = show.showDate
              ? new Date(show.showDate).toISOString().slice(0, 10)
              : "no-date";

            const startTime = show.startTime || show.showTime || "no-time";
            const screenNumber = show.screenNumber ?? "no-screen";

            const uniqueKey = [
              movieId,
              theatreId,
              showDate,
              startTime,
              screenNumber,
            ].join("_");

            return [uniqueKey, show];
          })
        ).values()
      );

      setShows(uniqueShows);
    } catch (err) {
      setShowError(
        err.response?.data?.message ||
          "Unable to load shows. Please try again."
      );
    } finally {
      setShowLoading(false);
    }
  };

  // CLOSE BOOKING MODAL
  const closeShowModal = () => {
    setSelectedMovie(null);
    setSelectedShow(null);
    setSelectedSeats([]);
    setUnavailableSeats([]);

    setBookingMessage("");
    setBookingError("");
    setShowError("");
  };

  // SELECT OR DESELECT SEAT
  const toggleSeat = (seat) => {
    if (unavailableSeats.includes(seat)) {
      return;
    }

    setBookingMessage("");
    setBookingError("");

    setSelectedSeats((previousSeats) => {
      if (previousSeats.includes(seat)) {
        return previousSeats.filter((item) => item !== seat);
      }

      if (previousSeats.length >= 8) {
        setBookingError("You can select a maximum of 8 seats.");
        return previousSeats;
      }

      return [...previousSeats, seat];
    });
  };

  // CANCEL PENDING BOOKING
  const cancelPendingBooking = async (bookingId) => {
    try {
      await API.put(
        `/bookings/${bookingId}/cancel`,
        {},
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      if (selectedShow?._id) {
        await fetchBookedSeats(selectedShow._id);
      }

      return true;
    } catch (err) {
      console.error(
        "Pending booking cancellation failed:",
        err.response?.data?.message || err.message
      );

      return false;
    }
  };

  // FETCH MY BOOKINGS
const fetchMyBookings = async () => {
  try {
    setMyBookingsLoading(true);
    setMyBookingsError("");

    const response = await API.get("/bookings/my-bookings", {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    setMyBookings(response.data.bookings || []);
  } catch (err) {
    setMyBookingsError(
      err.response?.data?.message ||
        "Unable to load your bookings. Please try again."
    );
  } finally {
    setMyBookingsLoading(false);
  }
};

// CANCEL MY PENDING BOOKING
const handleCancelMyBooking = async (booking) => {
  const confirmed = window.confirm(
    "Are you sure you want to cancel this pending booking?"
  );

  if (!confirmed) return;

  try {
    setCancellingBookingId(booking._id);
    setMyBookingsError("");

    const success = await cancelPendingBooking(booking._id);

    if (!success) {
      throw new Error("Unable to cancel this booking. Please try again.");
    }

    await fetchMyBookings();
  } catch (err) {
    setMyBookingsError(
      err.message || "Booking cancellation failed."
    );
  } finally {
    setCancellingBookingId("");
  }
};

  // RAZORPAY CHECKOUT
  const openRazorpayCheckout = async (booking) => {
    let checkoutFinished = false;

    try {
      const orderResponse = await API.post(
        "/payments",
        { bookingId: booking._id },
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      const { keyId, order } = orderResponse.data;

      if (!keyId || !order?.id) {
        throw new Error("Razorpay order details were not received.");
      }

      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error("Unable to load Razorpay checkout.");
      }

      const options = {
        key: keyId,
        amount: order.amount,
        currency: order.currency,
        name: "BookMyShow Capstone",
        description: `Movie booking - ${booking.numberOfTickets} tickets`,
        order_id: order.id,

        prefill: {
          name: currentUser?.name || "",
          email: currentUser?.email || "",
        },

        theme: {
          color: "#f84464",
        },

        handler: async (razorpayResponse) => {
          checkoutFinished = true;

          try {
            setBookingMessage("Verifying your payment...");
            setBookingError("");

            const verifyResponse = await API.post(
              "/payments/verify",
              {
                razorpay_order_id:
                  razorpayResponse.razorpay_order_id,
                razorpay_payment_id:
                  razorpayResponse.razorpay_payment_id,
                razorpay_signature:
                  razorpayResponse.razorpay_signature,
              },
              {
                headers: {
                  Authorization: `Bearer ${authToken}`,
                },
              }
            );

            setBookingMessage(
              verifyResponse.data.message ||
                "Payment successful! Your booking is confirmed."
            );

            if (selectedShow?._id) {
              await fetchBookedSeats(selectedShow._id);
            }

            setSelectedSeats([]);
            await fetchMyBookings();
          } catch (err) {
            setBookingMessage("");
            setBookingError(
              err.response?.data?.message ||
                "Payment was submitted, but verification failed. Please contact support before retrying."
            );
          }
        },

        modal: {
          ondismiss: async () => {
            if (checkoutFinished) return;

            checkoutFinished = true;

            const cancelled = await cancelPendingBooking(booking._id);

            setBookingMessage("");

            setBookingError(
              cancelled
                ? "Payment cancelled. Your pending booking was cancelled and seats released."
                : "Checkout closed. We could not confirm booking cancellation. Please check My Bookings."
            );
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", async (response) => {
        if (checkoutFinished) return;

        checkoutFinished = true;

        const cancelled = await cancelPendingBooking(booking._id);

        setBookingMessage("");

        setBookingError(
          response.error?.description ||
            "Payment failed. Please try again."
        );

        if (!cancelled) {
          setBookingError(
            "Payment failed, but booking cancellation could not be confirmed. Please check My Bookings."
          );
        }
      });

      razorpay.open();
    } catch (err) {
      console.error("Razorpay error:", err);

      if (!checkoutFinished) {
        checkoutFinished = true;
        await cancelPendingBooking(booking._id);
      }

      setBookingMessage("");
      setBookingError(
        err.response?.data?.message ||
          err.message ||
          "Unable to start payment. Please try again."
      );
    }
  };

  // CREATE BOOKING AND START PAYMENT
  const handleCreateBooking = async () => {
    if (!selectedShow) {
      setBookingError("Please select a show first.");
      return;
    }

    if (selectedSeats.length === 0) {
      setBookingError("Please select at least one seat.");
      return;
    }

    if (!authToken) {
      setAuthMode("login");
      setShowLogin(true);
      return;
    }

    try {
      setBookingLoading(true);
      setBookingError("");
      setBookingMessage("");

      const response = await API.post(
        "/bookings",
        {
          showId: selectedShow._id,
          seats: selectedSeats,
        },
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      const booking = response.data.booking;

      if (!booking?._id) {
        throw new Error("Booking ID was not received from the server.");
      }

      setUnavailableSeats((previousSeats) =>
        [...new Set([...previousSeats, ...selectedSeats])]
      );

      setBookingMessage("Booking created. Opening secure test checkout...");

      await openRazorpayCheckout(booking);
    } catch (err) {
      const status = err.response?.status;

      if (status === 401 || status === 403) {
        handleLogout();
        setAuthMode("login");
        setShowLogin(true);

        setBookingError(
          "Your session has expired. Please sign in again."
        );
      } else {
        setBookingMessage("");
        setBookingError(
          err.response?.data?.message ||
            err.message ||
            "Unable to create booking. Please try again."
        );
      }
    } finally {
      setBookingLoading(false);
    }
  };

  // TOTAL AMOUNT
  const totalAmount = selectedShow
    ? selectedSeats.length * Number(selectedShow.ticketPrice || 0)
    : 0;

  // MOVIE IMAGE
  const getMovieImage = (movie) => {
    if (movie.comingSoon) {
      return `https://placehold.co/300x450/24143d/ffffff?text=${encodeURIComponent(movie.title)}`;
    }

    return (
      movie.poster ||
      movie.posterUrl ||
      movie.image ||
      "https://placehold.co/300x450?text=Movie"
    );
  };

  // MOVIE TITLE
  const getMovieTitle = (movie) => {
    return movie.title || movie.name || "Untitled Movie";
  };

  // USER NAME
  const getUserName = () => {
    return currentUser?.name || "My Account";
  };

  // BOLLYWOOD SUGGESTIONS
  const bollywoodSuggestions = [
    {
      _id: "bollywood-3idiots",
      title: "3 Idiots",
      genre: "Comedy • Drama",
      language: "Hindi",
      comingSoon: true,
    },
    {
      _id: "bollywood-dangal",
      title: "Dangal",
      genre: "Drama • Sports",
      language: "Hindi",
      comingSoon: true,
    },
    {
      _id: "bollywood-jawan",
      title: "Jawan",
      genre: "Action • Thriller",
      language: "Hindi",
      comingSoon: true,
    },
    {
      _id: "bollywood-pathaan",
      title: "Pathaan",
      genre: "Action • Thriller",
      language: "Hindi",
      comingSoon: true,
    },
    {
      _id: "bollywood-znmd",
      title: "Zindagi Na Milegi Dobara",
      genre: "Comedy • Drama",
      language: "Hindi",
      comingSoon: true,
    },
    {
      _id: "bollywood-yjhd",
      title: "Yeh Jawaani Hai Deewani",
      genre: "Romance • Drama",
      language: "Hindi",
      comingSoon: true,
    },
  ];

  const allHomepageMovies = [
    ...movies,
    ...bollywoodSuggestions.filter(
      (suggestion) =>
        !movies.some(
          (movie) =>
            getMovieTitle(movie).toLowerCase() ===
            suggestion.title.toLowerCase()
        )
    ),
  ];

  // FILTER MOVIES
  const filteredMovies = allHomepageMovies.filter((movie) => {
    const title = getMovieTitle(movie).toLowerCase();
    const language = String(movie.language || "").toLowerCase();
    const genre = String(movie.genre || "").toLowerCase();

    const matchesSearch =
      !searchQuery.trim() ||
      title.includes(searchQuery.toLowerCase()) ||
      language.includes(searchQuery.toLowerCase()) ||
      genre.includes(searchQuery.toLowerCase());

    const matchesCategory =
      movieCategory === "all" ||
      language.includes("hindi") ||
      genre.includes("bollywood");

    return matchesSearch && matchesCategory;
  });

  const visibleMovies = showAllMovies
    ? filteredMovies
    : filteredMovies.slice(0, 4);

  // SCROLL TO SECTION
  const scrollToSection = (sectionId) => {
    document
      .getElementById(sectionId)
      ?.scrollIntoView({ behavior: "smooth" });
  };

  // ADMIN DASHBOARD
  if (currentUser?.role === "admin" && showAdminDashboard) {
    return (
      <AdminDashboard
        token={authToken}
        onBack={() => setShowAdminDashboard(false)}
      />
    );
  }

  return (
    <div className="app">
      {/* NAVBAR */}
      <nav className="navbar">
        <div className="nav-container">
          <div className="logo">
            <span>book</span>
            <span style={{ color: "#f84464" }}>my</span>
            <span>show</span>
          </div>

          <div className="search-box">
            <Search size={19} />

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                scrollToSection("movies-section");
              }}
              placeholder="Search movies, languages or genres..."
            />
          </div>

          <div className="nav-right">
            <div className="location">
              <MapPin size={17} />
              <span>Gurugram</span>
              <ChevronDown size={15} />
            </div>

            {!authToken ? (
              <button className="sign-in-btn" onClick={openLogin}>
                Sign in
              </button>
            ) : (
              <div className="account-wrapper">
                <button
                  className="sign-in-btn account-button"
                  onClick={() =>
                    setShowAccountMenu((previous) => !previous)
                  }
                >
                  <User size={16} />
                  <span>{getUserName()}</span>
                  <ChevronDown size={15} />
                </button>

                {showAccountMenu && (
                  <div className="account-dropdown">
                    <div className="account-info">
                      <strong>{getUserName()}</strong>

                      <span>
                        {currentUser?.email ||
                          localStorage.getItem("bookmyshow_user_email")}
                      </span>

                      {currentUser?.role && (
                        <small>
                          {currentUser.role.toUpperCase()}
                        </small>
                      )}
                    </div>

                    <button
                      type="button"
                      className="admin-menu-btn"
                      onClick={() => {
                        setShowMyBookings(true);
                        setShowAccountMenu(false);
                        fetchMyBookings();
                      }}
                    >
                      <CheckCircle size={17} />
                      My Bookings
                    </button>

                    {currentUser?.role === "admin" && (
                      <button
                        className="admin-menu-btn"
                        onClick={() => {
                          setShowAdminDashboard(true);
                          setShowAccountMenu(false);
                        }}
                      >
                        <Lock size={17} />
                        Admin Dashboard
                      </button>
                    )}

                    <button
                      className="logout-btn"
                      onClick={handleLogout}
                    >
                      <LogOut size={17} />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}

            <button className="menu-btn" aria-label="Menu">
              <Menu size={23} />
            </button>
          </div>
        </div>
      </nav>

      {/* CATEGORY BAR */}
      <div className="category-bar">
        <div className="category-left">
          <button
            type="button"
            onClick={() => scrollToSection("movies-section")}
          >
            Movies
          </button>

          <button
            type="button"
            onClick={() => scrollToSection("bollywood-section")}
          >
            Bollywood
          </button>

          <button
            type="button"
            onClick={() => scrollToSection("events-section")}
          >
            Events
          </button>

          <button
            type="button"
            onClick={() => scrollToSection("events-section")}
          >
            Plays
          </button>

          <button
            type="button"
            onClick={() => scrollToSection("sports-section")}
          >
            Sports
          </button>

          <button
            type="button"
            onClick={() => scrollToSection("events-section")}
          >
            Activities
          </button>
        </div>

        <div className="category-right">
          <span>ListYourShow</span>
          <span>Corporates</span>
          <span>Offers</span>
          <span>Gift Cards</span>
        </div>
      </div>

      {/* LIVE NETFLIX-STYLE HERO */}
      <section
        key={activeHeroSlide}
        className="hero-section live-hero"
        style={{
          backgroundImage: `
            linear-gradient(
              90deg,
              rgba(8, 12, 25, 0.92) 0%,
              rgba(8, 12, 25, 0.65) 48%,
              rgba(8, 12, 25, 0.15) 100%
            ),
            linear-gradient(
              0deg,
              rgba(8, 12, 25, 0.65),
              transparent 55%
            ),
            url("${heroSlides[activeHeroSlide].image}")
          `,
        }}
      >
        <div className="hero-content live-hero-content">
          <span className="hero-tag">
            <span className="live-dot"></span>
            {heroSlides[activeHeroSlide].tag}
          </span>

          <h1 className="hero-title">
            {heroSlides[activeHeroSlide].title}
          </h1>

          <p>{heroSlides[activeHeroSlide].subtitle}</p>

          <button
            className="hero-button"
            onClick={() => scrollToSection("movies-section")}
          >
            Explore Movies
            <ArrowRight size={18} />
          </button>

          <div className="hero-indicators">
            {heroSlides.map((slide, index) => (
              <button
                key={index}
                type="button"
                className={`hero-indicator ${
                  activeHeroSlide === index ? "active" : ""
                }`}
                onClick={() => setActiveHeroSlide(index)}
                aria-label={`Show slide ${index + 1}`}
              />
            ))}
          </div>
        </div>

        <div className="hero-slide-count">
          0{activeHeroSlide + 1}
          <span> / 0{heroSlides.length}</span>
        </div>
      </section>

      {/* MOVIES */}
      <section className="movies-section" id="movies-section">
        <div className="section-heading">
          <h2>Recommended Movies</h2>

          <button
            type="button"
            className="see-all-btn"
            onClick={() => setShowAllMovies((value) => !value)}
          >
            {showAllMovies ? "Show Less" : "See All"}
            <ArrowRight size={16} />
          </button>
        </div>

        <div className="movie-filter-row">
          <button
            type="button"
            className={movieCategory === "all" ? "active" : ""}
            onClick={() => {
              setMovieCategory("all");
              setShowAllMovies(true);
            }}
          >
            All Movies
          </button>

          <button
            type="button"
            className={movieCategory === "bollywood" ? "active" : ""}
            onClick={() => {
              setMovieCategory("bollywood");
              setShowAllMovies(true);
            }}
          >
            Bollywood
          </button>
        </div>

        {loading && <p>Loading movies...</p>}

        {error && <p className="error-message">{error}</p>}

        {!loading && !error && filteredMovies.length === 0 && (
          <p>No matching movies found. Try another search or category.</p>
        )}

        <div className="movie-grid">
          {visibleMovies.map((movie) => (
            <div className="movie-card" key={movie._id}>
              <img
                src={getMovieImage(movie)}
                alt={getMovieTitle(movie)}
                className="movie-poster"
              />

              <div className="movie-info">
                <h3>{getMovieTitle(movie)}</h3>

                <p>
                  {movie.genre || "Movie"}
                  {movie.language ? ` • ${movie.language}` : ""}
                </p>

                {movie.comingSoon ? (
                  <button
                    className="book-button"
                    type="button"
                    disabled
                  >
                    Coming Soon
                  </button>
                ) : (
                  <button
                    className="book-button"
                    onClick={() => handleBookTickets(movie)}
                  >
                    Book Tickets
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div id="bollywood-section" className="bollywood-note">
          <h3>Bollywood Picks</h3>

          <p>
            Popular Hindi movies are shown as Coming Soon until their
            movie and show schedules are added to the database.
          </p>
        </div>
      </section>

      {/* EVENTS */}
      <section className="events-section" id="events-section">
        <div className="section-heading">
          <h2>The Best of Entertainment</h2>

          <button
            type="button"
            className="see-all-btn"
            onClick={() => setShowAllEvents((value) => !value)}
          >
            {showAllEvents ? "Show Less" : "See All"}
            <ArrowRight size={16} />
          </button>
        </div>

        <div className="events-grid">
          <div className="event-card">
            <div className="event-icon">🎵</div>
            <h3>Live Music</h3>
            <p>Discover live music events.</p>

            <button
              type="button"
              className="book-button"
              onClick={() => setSelectedSport("Live Music")}
            >
              Explore
            </button>
          </div>

          <div className="event-card">
            <div className="event-icon">🎭</div>
            <h3>Comedy & Plays</h3>
            <p>Enjoy amazing stage performances.</p>

            <button
              type="button"
              className="book-button"
              onClick={() => setSelectedSport("Comedy & Plays")}
            >
              Explore
            </button>
          </div>

          <div className="event-card" id="sports-section">
            <div className="event-icon">🏏</div>
            <h3>Sports</h3>
            <p>Explore cricket, football and other sports.</p>

            <button
              type="button"
              className="book-button"
              onClick={() => setSelectedSport("Sports")}
            >
              Explore Sports
            </button>
          </div>

          <div className="event-card">
            <div className="event-icon">🎮</div>
            <h3>Activities</h3>
            <p>Find fun activities around you.</p>

            <button
              type="button"
              className="book-button"
              onClick={() => setSelectedSport("Activities")}
            >
              Explore
            </button>
          </div>
        </div>

        {showAllEvents && (
          <div className="extra-events-panel">
            <h3>Explore more entertainment</h3>

            <p>
              Choose a category above to explore it. Event ticket
              listings will appear here when they are added by the
              administrator.
            </p>

            <div className="extra-event-tags">
              {[
                "Cricket",
                "Football",
                "Badminton",
                "Live Concerts",
                "Stand-up Comedy",
                "Workshops",
              ].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setSelectedSport(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}

        {selectedSport && (
          <div className="sports-detail-panel">
            <button
              type="button"
              className="detail-close-btn"
              onClick={() => setSelectedSport("")}
            >
              ×
            </button>

            <h3>{selectedSport}</h3>

            <p>
              Explore {selectedSport.toLowerCase()} experiences.
              There are no bookable listings in the database yet.
              An admin can add events and schedules to enable ticket
              booking here.
            </p>
          </div>
        )}
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-logo">
          book<span>my</span>show
        </div>

        <p>
          Your one-stop destination for movies, events and entertainment.
        </p>

        <p>© 2026 BookMyShow Capstone Project</p>
      </footer>

      {/* SHOW AND SEAT SELECTION MODAL */}
      {selectedMovie && (
        <div className="modal-overlay" onClick={closeShowModal}>
          <div
            className="booking-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>{getMovieTitle(selectedMovie)}</h2>
                <p>Select a show and your seats</p>
              </div>

              <button
                className="close-modal"
                onClick={closeShowModal}
                aria-label="Close"
              >
                <X />
              </button>
            </div>

            {showLoading && <p>Loading available shows...</p>}

            {showError && (
              <p className="error-message">{showError}</p>
            )}

            {!showLoading && !showError && shows.length === 0 && (
              <p>No shows available for this movie.</p>
            )}

            {shows.length > 0 && (
              <div className="show-list">
                <h3>Available Shows</h3>

                {shows.map((show) => (
                  <button
                    key={show._id}
                    className={`show-option ${
                      selectedShow?._id === show._id ? "selected" : ""
                    }`}
                    onClick={() => handleSelectShow(show)}
                  >
                    <strong>
                      {show.startTime || show.showTime || "Show time"}
                    </strong>

                    <span>₹{show.ticketPrice || 0}</span>

                    <small>
                      {show.showDate &&
                      !Number.isNaN(new Date(show.showDate).getTime())
                        ? new Date(show.showDate).toLocaleDateString(
                            "en-IN",
                            {
                              day: "2-digit",
                              month: "long",
                              year: "numeric",
                              timeZone: "Asia/Kolkata",
                            }
                          )
                        : "Date not available"}
                    </small>

                    <small>
                      {show.theatre?.name || "Theatre"}
                      {show.screenNumber
                        ? ` · Screen ${show.screenNumber}`
                        : ""}
                      {show.endTime ? ` · Ends ${show.endTime}` : ""}
                    </small>

                    <small>
                      {typeof show.availableSeats === "number"
                        ? `${show.availableSeats} seats available`
                        : ""}
                    </small>
                  </button>
                ))}
              </div>
            )}

            {selectedShow && (
              <div className="seat-section">
                <h3>Select Your Seats</h3>

                <div className="screen-label">SCREEN THIS WAY</div>

                <div className="seat-layout">
                  {seatRows.map((row) => (
                    <div className="seat-row" key={row}>
                      <span className="row-label">{row}</span>

                      {Array.from({ length: 10 }, (_, index) => {
                        const seat = `${row}${index + 1}`;
                        const isSelected = selectedSeats.includes(seat);
                        const isUnavailable =
                          unavailableSeats.includes(seat);

                        return (
                          <button
                            key={seat}
                            type="button"
                            disabled={isUnavailable}
                            className={`seat ${
                              isSelected ? "selected" : ""
                            } ${
                              isUnavailable ? "unavailable" : ""
                            }`}
                            onClick={() => toggleSeat(seat)}
                            title={
                              isUnavailable
                                ? `${seat} is already booked`
                                : `Select ${seat}`
                            }
                          >
                            {index + 1}
                          </button>
                        );
                      })}

                      <span className="row-label">{row}</span>
                    </div>
                  ))}
                </div>

                <div className="seat-legend">
                  <span>
                    <i className="legend-available" /> Available
                  </span>

                  <span>
                    <i className="legend-selected" /> Selected
                  </span>

                  <span>
                    <i className="legend-unavailable" /> Booked
                  </span>
                </div>

                <div className="booking-summary">
                  <div>
                    <strong>Selected Seats</strong>

                    <p>
                      {selectedSeats.length > 0
                        ? selectedSeats.join(", ")
                        : "No seats selected"}
                    </p>
                  </div>

                  <div>
                    <strong>Total Amount</strong>
                    <p>₹{totalAmount}</p>
                  </div>
                </div>

                {bookingError && (
                  <p className="error-message">{bookingError}</p>
                )}

                {bookingMessage && (
                  <div className="success-message">
                    <CheckCircle size={18} />
                    <span>{bookingMessage}</span>
                  </div>
                )}

                <button
                  className="confirm-booking-btn"
                  onClick={handleCreateBooking}
                  disabled={bookingLoading}
                >
                  {bookingLoading
                    ? "Processing..."
                    : authToken
                    ? "Proceed to Payment"
                    : "Sign In to Continue"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MY BOOKINGS MODAL */}
      {showMyBookings && (
        <div
          className="modal-overlay"
          onClick={() => setShowMyBookings(false)}
          style={{ zIndex: 1200 }}
        >
          <div
            className="booking-modal my-bookings-modal"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "900px", width: "min(900px, 94vw)" }}
          >
            <div className="modal-header">
              <div>
                <h2>My Bookings</h2>
                <p>View your ticket history and booking status</p>
              </div>
              <button
                className="close-modal"
                onClick={() => setShowMyBookings(false)}
                aria-label="Close My Bookings"
              >
                <X />
              </button>
            </div>

            <div style={{ padding: "8px 0 18px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "18px" }}>
                <div>
                  <strong style={{ fontSize: "15px", color: "#172033" }}>
                    {myBookings.length} booking{myBookings.length === 1 ? "" : "s"}
                  </strong>
                  <p style={{ margin: "4px 0 0", color: "#718096", fontSize: "13px" }}>
                    Your bookings are linked to your account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fetchMyBookings}
                  disabled={myBookingsLoading}
                  style={{
                    border: "1px solid #d9e0eb",
                    background: "#fff",
                    color: "#26364d",
                    borderRadius: "9px",
                    padding: "9px 14px",
                    cursor: myBookingsLoading ? "not-allowed" : "pointer",
                    fontWeight: 600
                  }}
                >
                  {myBookingsLoading ? "Refreshing..." : "↻ Refresh"}
                </button>
              </div>

              {myBookingsError && (
                <div className="error-message" style={{ marginBottom: "14px" }}>
                  {myBookingsError}
                </div>
              )}

              {myBookingsLoading ? (
                <div style={{ padding: "42px 12px", textAlign: "center", color: "#718096" }}>
                  Loading your bookings...
                </div>
              ) : myBookings.length === 0 ? (
                <div style={{ padding: "42px 16px", textAlign: "center", background: "#f7f9fc", borderRadius: "14px" }}>
                  <div style={{ fontSize: "38px", marginBottom: "10px" }}>🎟️</div>
                  <h3 style={{ margin: "0 0 7px", color: "#1e293b" }}>No bookings yet</h3>
                  <p style={{ margin: "0 0 18px", color: "#718096", fontSize: "14px" }}>
                    Your movie tickets will appear here after you book them.
                  </p>
                  <button
                    type="button"
                    className="book-button"
                    onClick={() => setShowMyBookings(false)}
                  >
                    Explore Movies
                  </button>
                </div>
              ) : (
                <div style={{ display: "grid", gap: "14px" }}>
                  {myBookings.map((booking) => {
                    const show = booking.show || {};
                    const movie = show.movie || {};
                    const theatre = show.theatre || {};
                    const bookingStatus = String(booking.bookingStatus || booking.status || "pending").toLowerCase();
                    const paymentStatus = String(booking.paymentStatus || "pending").toLowerCase();
                    const canCancel = bookingStatus === "pending" && paymentStatus === "pending";
                    const seats = Array.isArray(booking.seats)
                      ? booking.seats
                      : [];
                    const bookingDate = booking.createdAt
                      ? new Date(booking.createdAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short"
                        })
                      : "Date unavailable";
                    const showDate = show.showDate
                      ? new Date(show.showDate).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          timeZone: "Asia/Kolkata"
                        })
                      : "Date unavailable";
                    const amount = booking.totalAmount ?? booking.amount ?? booking.totalPrice;

                    return (
                      <article
                        key={booking._id}
                        style={{
                          border: "1px solid #e3e8f0",
                          borderRadius: "14px",
                          padding: "17px",
                          background: "#fff",
                          boxShadow: "0 4px 14px rgba(15, 23, 42, 0.04)"
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap" }}>
                          <div>
                            <h3 style={{ margin: "0 0 5px", color: "#172033", fontSize: "18px" }}>
                              {movie.title || movie.name || "Movie booking"}
                            </h3>
                            <p style={{ margin: 0, color: "#718096", fontSize: "13px" }}>
                              Booking ID: {String(booking._id).slice(-10).toUpperCase()}
                            </p>
                          </div>
                          <div style={{ display: "flex", gap: "7px", flexWrap: "wrap" }}>
                            <span style={{
                              padding: "6px 10px",
                              borderRadius: "20px",
                              fontSize: "11px",
                              fontWeight: 700,
                              textTransform: "uppercase",
                              background: bookingStatus === "confirmed" ? "#e7f8ee" : bookingStatus === "cancelled" ? "#feecec" : "#fff5df",
                              color: bookingStatus === "confirmed" ? "#16834a" : bookingStatus === "cancelled" ? "#c53030" : "#a56a00"
                            }}>
                              {bookingStatus}
                            </span>
                            <span style={{
                              padding: "6px 10px",
                              borderRadius: "20px",
                              fontSize: "11px",
                              fontWeight: 700,
                              textTransform: "uppercase",
                              background: paymentStatus === "paid" || paymentStatus === "completed" ? "#e7f8ee" : "#f0f3f8",
                              color: paymentStatus === "paid" || paymentStatus === "completed" ? "#16834a" : "#526176"
                            }}>
                              {paymentStatus}
                            </span>
                          </div>
                        </div>

                        <div style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
                          gap: "13px",
                          marginTop: "17px",
                          padding: "14px",
                          borderRadius: "10px",
                          background: "#f7f9fc"
                        }}>
                          <div>
                            <small style={{ color: "#8792a2" }}>THEATRE</small>
                            <p style={{ margin: "4px 0 0", color: "#26364d", fontWeight: 600 }}>{theatre.name || "Theatre"}</p>
                            <small style={{ color: "#718096" }}>
  {typeof theatre.location === "string"
    ? theatre.location
    : [
        theatre.location?.address,
        theatre.location?.city,
        theatre.location?.state,
      ]
        .filter(Boolean)
        .join(", ")}
</small>
                          </div>
                          <div>
                            <small style={{ color: "#8792a2" }}>SHOW DATE & TIME</small>
                            <p style={{ margin: "4px 0 0", color: "#26364d", fontWeight: 600 }}>{showDate}</p>
                            <small style={{ color: "#718096" }}>{show.startTime || show.showTime || "Time unavailable"}</small>
                          </div>
                          <div>
                            <small style={{ color: "#8792a2" }}>SEATS</small>
                            <p style={{ margin: "4px 0 0", color: "#26364d", fontWeight: 600 }}>
                              {seats.length ? seats.join(", ") : `${booking.numberOfTickets || 0} ticket(s)`}
                            </p>
                          </div>
                          <div>
                            <small style={{ color: "#8792a2" }}>TOTAL</small>
                            <p style={{ margin: "4px 0 0", color: "#26364d", fontWeight: 700 }}>
                              {amount !== undefined && amount !== null ? `₹${amount}` : "Amount unavailable"}
                            </p>
                          </div>
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginTop: "13px" }}>
                          <small style={{ color: "#8792a2" }}>Booked on {bookingDate}</small>
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => handleCancelMyBooking(booking)}
                              disabled={cancellingBookingId === booking._id}
                              style={{
                                border: "1px solid #f2b8b8",
                                background: "#fff7f7",
                                color: "#c53030",
                                borderRadius: "8px",
                                padding: "8px 12px",
                                fontWeight: 600,
                                cursor: cancellingBookingId === booking._id ? "not-allowed" : "pointer"
                              }}
                            >
                              {cancellingBookingId === booking._id ? "Cancelling..." : "Cancel pending booking"}
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* LOGIN / REGISTER MODAL */}
      {showLogin && (
        <div
          className="modal-overlay auth-overlay"
          onClick={() => {
            setShowLogin(false);
            setLoginError("");
          }}
        >
          <div
            className="auth-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close-modal auth-close"
              onClick={() => {
                setShowLogin(false);
                setLoginError("");
              }}
              aria-label="Close"
            >
              <X />
            </button>

            <div className="auth-logo">
              book<span>my</span>show
            </div>

            <div className="auth-heading">
              <h2>
                {authMode === "login"
                  ? "Welcome back!"
                  : "Create your account"}
              </h2>

              <p>
                {authMode === "login"
                  ? "Sign in to continue booking tickets."
                  : "Join us and discover amazing entertainment."}
              </p>
            </div>

            <form
              onSubmit={
                authMode === "login" ? handleLogin : handleRegister
              }
              className="auth-form"
            >
              {authMode === "register" && (
                <div className="auth-input-group">
                  <User size={18} />

                  <input
                    type="text"
                    placeholder="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    minLength={2}
                  />
                </div>
              )}

              <div className="auth-input-group">
                <Mail size={18} />

                <input
                  type="email"
                  placeholder="Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="auth-input-group">
                <Lock size={18} />

                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>

              {loginError && (
                <p className="error-message">{loginError}</p>
              )}

              <button
                type="submit"
                className="auth-submit-btn"
                disabled={loginLoading}
              >
                {loginLoading
                  ? "Please wait..."
                  : authMode === "login"
                  ? "Sign In"
                  : "Create Account"}
              </button>
            </form>

            {/* GITHUB LOGIN */}
            {authMode === "login" && (
              <>
                <div className="auth-divider">
                  <span>OR CONTINUE WITH</span>
                </div>

                <button
                  type="button"
                  className="github-login-btn"
                  onClick={handleGitHubLogin}
                  disabled={loginLoading}
                >
                  <span style={{ fontWeight: "bold", fontSize: "18px" }}>GH</span>
                  Continue with GitHub
                </button>
              </>
            )}

            <div className="auth-switch">
              {authMode === "login" ? (
                <p>
                  Don't have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchAuthMode("register")}
                  >
                    Sign Up
                  </button>
                </p>
              ) : (
                <p>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchAuthMode("login")}
                  >
                    Sign In
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
