import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/user.js';

export const register = async (req, res) => {
  try {
    const { name, contact, password, role } = req.body;

    // Validation
    if (!name || !contact || !password) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    // Check existing contact
    const existingUser = await User.findOne({ contact });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this contact already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const newUser = new User({
      name,
      contact,
      password: hashedPassword,
      role,
    });

    await newUser.save();

    res.status(201).json({ 
      message: 'User registered successfully', 
      user: { 
        id: newUser._id, 
        name: newUser.name, 
        contact: newUser.contact, 
        role: newUser.role 
      } 
    });
  } catch (error) {
    console.error('Error in register:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

export const login = async (req, res) => {
  try {
    const { contact, password } = req.body;

    // Validation
    if (!contact || !password) {
      return res.status(400).json({ message: 'Please provide both contact and password' });
    }

    // Check if user exists
    const user = await User.findOne({ contact });
    if (!user) {
      return res.status(400).json({ message: 'Invalid contact or password' });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid contact or password' });
    }

    // Generate JWT
    const payload = {
      userId: user._id,
      role: user.role,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: '1d', // Token expires in 1 day
    });

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000 // 1 day
    });

    res.status(200).json({ 
      message: 'Login successful', 
      user: { 
        id: user._id, 
        name: user.name, 
        contact: user.contact, 
        role: user.role 
      },
      token
    });
  } catch (error) {
    console.error('Error in login:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
};
