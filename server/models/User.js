const mongoose = require("mongoose");

const allowedRoles = [
  "OWNER",
  "CO_OWNER",
  "SUPER_ADMIN",
  "ADMIN",
  "MODERATOR",
  "SUPER_VIP",
  "VIP",
  "USER"
];

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 30
    },

    usernameLower: {
      type: String,
      required: true,
      unique: true,
      index: true
    },

    password: {
      type: String,
      required: true
    },

    age: {
      type: Number,
      required: true,
      min: 13,
      max: 20
    },

    gender: {
      type: String,
      default: "Other",
      maxlength: 30
    },

    country: {
      type: String,
      default: "Not set",
      maxlength: 60
    },

    // ✅ Profile Picture
    avatar: {
      type: String,
      default: "/uploads/default.png"
    },

    role: {
      type: String,
      enum: allowedRoles,
      default: "USER"
    },

    bio: {
      type: String,
      default: "",
      maxlength: 250
    },

    relationship: {
      type: String,
      default: "Not set",
      maxlength: 40
    },

    mood: {
      type: String,
      default: "Available",
      maxlength: 80
    },

    banned: {
      type: Boolean,
      default: false
    },

    muted: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

userSchema.pre("validate", function (next) {
  this.username = String(this.username || "").trim();
  this.usernameLower = this.username.toLowerCase();
  next();
});

module.exports = mongoose.model("User", userSchema);
module.exports.allowedRoles = allowedRoles;