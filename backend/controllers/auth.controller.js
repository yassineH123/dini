// Contrôleur d'authentification
const User = require('../models/User.model');
const OTP = require('../models/OTP.model');
const jwt = require('jsonwebtoken');
const jwtConfig = require('../config/jwt');

class AuthController {
  // Inscription
  static async signup(req, res) {
    try {
      const { name, identifier, password } = req.body;

      if (!name || !identifier || !password) {
        return res.status(400).json({
          success: false,
          message: 'Tous les champs sont requis'
        });
      }

      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Le mot de passe doit contenir au moins 6 caractères'
        });
      }

      // Vérifier si l'utilisateur existe déjà
      const existingUser = User.findByIdentifier(identifier);
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Cet email ou numéro de téléphone est déjà utilisé'
        });
      }

      // Déterminer si c'est un email ou un téléphone
      const isEmail = identifier.includes('@');
      const userData = {
        name,
        password,
        [isEmail ? 'email' : 'phone']: identifier
      };

      // Créer l'utilisateur (non vérifié pour l'instant)
      const user = User.create(userData);

      // Générer et envoyer le code OTP
      const otpRecord = OTP.create(identifier);
      
      // En production, envoyer le code par SMS/Email ici
      // Pour l'instant, on affiche le code dans la console et dans la réponse
      console.log(`\n${'='.repeat(60)}`);
      console.log(`📧 CODE OTP POUR ${identifier.toUpperCase()}`);
      console.log(`🔐 CODE: ${otpRecord.code}`);
      console.log(`⏰ Expire dans 10 minutes`);
      console.log(`${'='.repeat(60)}\n`);

      res.status(201).json({
        success: true,
        message: 'Code OTP envoyé avec succès',
        data: {
          identifier,
          // En développement, on renvoie toujours le code pour faciliter les tests
          otp: otpRecord.code,
          message: '⚠️ Mode développement : Le code OTP est affiché ci-dessous et dans la console du serveur'
        }
      });
    } catch (error) {
      console.error('Erreur signup:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de l\'inscription',
        error: error.message
      });
    }
  }

  // Vérification OTP
  static async verifyOTP(req, res) {
    try {
      const { identifier, otp, name, password } = req.body;

      if (!identifier || !otp) {
        return res.status(400).json({
          success: false,
          message: 'Identifiant et code OTP requis'
        });
      }

      // Vérifier le code OTP
      const verification = OTP.verify(identifier, otp);
      
      if (!verification.valid) {
        return res.status(400).json({
          success: false,
          message: verification.message
        });
      }

      // Trouver l'utilisateur
      let user = User.findByIdentifier(identifier);
      
      if (!user) {
        // Si l'utilisateur n'existe pas encore, le créer
        if (!name || !password) {
          return res.status(400).json({
            success: false,
            message: 'Nom et mot de passe requis pour créer le compte'
          });
        }

        const isEmail = identifier.includes('@');
        const userData = {
          name,
          password,
          [isEmail ? 'email' : 'phone']: identifier
        };
        user = User.create(userData);
      }

      // Marquer l'utilisateur comme vérifié
      user = User.updateVerification(user.id, true);

      // Générer le token JWT
      const token = jwt.sign(
        { userId: user.id, email: user.email, phone: user.phone },
        jwtConfig.secret,
        { expiresIn: jwtConfig.expiresIn }
      );

      res.json({
        success: true,
        message: 'Compte créé et vérifié avec succès',
        data: {
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            verified: user.verified
          }
        }
      });
    } catch (error) {
      console.error('Erreur verifyOTP:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la vérification',
        error: error.message
      });
    }
  }

  // Connexion
  static async login(req, res) {
    try {
      const { identifier, password } = req.body;

      if (!identifier || !password) {
        return res.status(400).json({
          success: false,
          message: 'Identifiant et mot de passe requis'
        });
      }

      // Trouver l'utilisateur
      const user = User.findByIdentifier(identifier);
      
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Identifiants incorrects'
        });
      }

      // Vérifier le mot de passe
      if (!User.verifyPassword(user, password)) {
        return res.status(401).json({
          success: false,
          message: 'Identifiants incorrects'
        });
      }

      // Générer le token JWT
      const token = jwt.sign(
        { userId: user.id, email: user.email, phone: user.phone },
        jwtConfig.secret,
        { expiresIn: jwtConfig.expiresIn }
      );

      res.json({
        success: true,
        message: 'Connexion réussie',
        data: {
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            verified: user.verified
          }
        }
      });
    } catch (error) {
      console.error('Erreur login:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la connexion',
        error: error.message
      });
    }
  }

  // Renvoyer OTP
  static async resendOTP(req, res) {
    try {
      const { identifier } = req.body;

      if (!identifier) {
        return res.status(400).json({
          success: false,
          message: 'Identifiant requis'
        });
      }

      const otpRecord = OTP.create(identifier);
      
      // En production, envoyer le code par SMS/Email ici
      console.log(`\n${'='.repeat(60)}`);
      console.log(`📧 NOUVEAU CODE OTP POUR ${identifier.toUpperCase()}`);
      console.log(`🔐 CODE: ${otpRecord.code}`);
      console.log(`⏰ Expire dans 10 minutes`);
      console.log(`${'='.repeat(60)}\n`);

      res.json({
        success: true,
        message: 'Nouveau code OTP envoyé',
        data: {
          identifier,
          otp: otpRecord.code,
          message: '⚠️ Mode développement : Le code OTP est affiché ci-dessous et dans la console du serveur'
        }
      });
    } catch (error) {
      console.error('Erreur resendOTP:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de l\'envoi du code',
        error: error.message
      });
    }
  }

  // Profil utilisateur
  static async getProfile(req, res) {
    try {
      const user = User.findById(req.user.id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Utilisateur non trouvé'
        });
      }

      res.json({
        success: true,
        data: { user }
      });
    } catch (error) {
      console.error('Erreur getProfile:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération du profil',
        error: error.message
      });
    }
  }

  // Mettre à jour le profil
  static async updateProfile(req, res) {
    try {
      const updates = req.body;
      const user = User.update(req.user.id, updates);

      res.json({
        success: true,
        message: 'Profil mis à jour avec succès',
        data: { user }
      });
    } catch (error) {
      console.error('Erreur updateProfile:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la mise à jour du profil',
        error: error.message
      });
    }
  }
}

module.exports = AuthController;


