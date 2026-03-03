import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

enum SchoolTier { earlyYears, primary, junior, senior, university }

class AppTheme {
  // ── Brand Colours ─────────────────────────────────────────
  static const Color navyDark      = Color(0xFF1A2B5F);
  static const Color navy          = Color(0xFF1E3A8A);
  static const Color navyLight     = Color(0xFF3B5BBD);
  static const Color gold          = Color(0xFFD4A017);
  static const Color goldLight     = Color(0xFFF5E6C8);

  // ── Tier Colours ──────────────────────────────────────────
  static const Map<SchoolTier, TierTheme> tierThemes = {
    SchoolTier.earlyYears:  TierTheme(primary: Color(0xFFFF8FAB), accent: Color(0xFFFFD700), bg: Color(0xFFFFF8F9)),
    SchoolTier.primary:     TierTheme(primary: Color(0xFF2563EB), accent: Color(0xFF22C55E), bg: Color(0xFFEFF6FF)),
    SchoolTier.junior:      TierTheme(primary: Color(0xFF0891B2), accent: Color(0xFFF59E0B), bg: Color(0xFFECFEFF)),
    SchoolTier.senior:      TierTheme(primary: Color(0xFF1E3A8A), accent: Color(0xFFD4A017), bg: Color(0xFFF0F4FF)),
    SchoolTier.university:  TierTheme(primary: Color(0xFF1E293B), accent: Color(0xFF64748B), bg: Color(0xFFF8FAFC)),
  };

  // ── Pathway Colours ───────────────────────────────────────
  static const Color stemPrimary    = Color(0xFF1D4ED8);
  static const Color stemLight      = Color(0xFFDBEAFE);
  static const Color socialPrimary  = Color(0xFFD97706);
  static const Color socialLight    = Color(0xFFFEF3C7);
  static const Color artsPrimary    = Color(0xFF7C3AED);
  static const Color artsLight      = Color(0xFFEDE9FE);

  // ── Default Theme ─────────────────────────────────────────
  static ThemeData get defaultTheme => _buildTheme(SchoolTier.senior);

  static ThemeData tierTheme(SchoolTier tier) => _buildTheme(tier);

  static ThemeData _buildTheme(SchoolTier tier) {
    final tt = tierThemes[tier]!;
    final isEarlyYears = tier == SchoolTier.earlyYears;

    return ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: tt.primary,
        primary: tt.primary,
        secondary: tt.accent,
        surface: tt.bg,
        error: const Color(0xFFEF4444),
      ),
      scaffoldBackgroundColor: tt.bg,

      // ── Typography ─────────────────────────────────────────
      textTheme: isEarlyYears
          ? GoogleFonts.nunitoTextTheme().copyWith(
              displayLarge: GoogleFonts.nunito(fontSize: 32, fontWeight: FontWeight.w800, color: navyDark),
              headlineMedium: GoogleFonts.nunito(fontSize: 24, fontWeight: FontWeight.w700, color: navyDark),
              bodyLarge: GoogleFonts.nunito(fontSize: 18, fontWeight: FontWeight.w600),
              bodyMedium: GoogleFonts.nunito(fontSize: 16),
            )
          : GoogleFonts.plusJakartaSansTextTheme().copyWith(
              displayLarge: GoogleFonts.playfairDisplay(fontSize: 32, fontWeight: FontWeight.w700, color: navyDark),
              headlineMedium: GoogleFonts.plusJakartaSans(fontSize: 22, fontWeight: FontWeight.w700, color: navyDark),
              bodyLarge: GoogleFonts.plusJakartaSans(fontSize: 16),
              bodyMedium: GoogleFonts.plusJakartaSans(fontSize: 14),
            ),

      // ── App Bar ────────────────────────────────────────────
      appBarTheme: AppBarTheme(
        backgroundColor: tt.primary,
        foregroundColor: Colors.white,
        elevation: 0,
        centerTitle: false,
        titleTextStyle: GoogleFonts.playfairDisplay(
          fontSize: 20,
          fontWeight: FontWeight.w700,
          color: Colors.white,
        ),
      ),

      // ── Cards ──────────────────────────────────────────────
      cardTheme: CardTheme(
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: const BorderSide(color: Color(0xFFE5E7EB), width: 1),
        ),
        color: Colors.white,
      ),

      // ── Buttons ────────────────────────────────────────────
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: tt.primary,
          foregroundColor: Colors.white,
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          textStyle: GoogleFonts.plusJakartaSans(fontSize: 15, fontWeight: FontWeight.w700),
          minimumSize: const Size(double.infinity, 52),
        ),
      ),

      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: tt.primary,
          side: BorderSide(color: tt.primary),
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          minimumSize: const Size(double.infinity, 52),
        ),
      ),

      // ── Input ──────────────────────────────────────────────
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: Color(0xFFE5E7EB)),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: Color(0xFFE5E7EB)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: tt.primary, width: 2),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
        hintStyle: const TextStyle(color: Color(0xFF9CA3AF)),
      ),

      // ── Bottom Nav ─────────────────────────────────────────
      bottomNavigationBarTheme: BottomNavigationBarThemeData(
        backgroundColor: Colors.white,
        selectedItemColor: tt.primary,
        unselectedItemColor: const Color(0xFF9CA3AF),
        type: BottomNavigationBarType.fixed,
        elevation: 0,
        selectedLabelStyle: GoogleFonts.plusJakartaSans(fontSize: 11, fontWeight: FontWeight.w600),
        unselectedLabelStyle: GoogleFonts.plusJakartaSans(fontSize: 11),
      ),

      // ── Chip ──────────────────────────────────────────────
      chipTheme: ChipThemeData(
        backgroundColor: tt.accent.withOpacity(0.15),
        selectedColor: tt.primary,
        labelStyle: GoogleFonts.plusJakartaSans(fontSize: 12, fontWeight: FontWeight.w600),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      ),
    );
  }
}

class TierTheme {
  final Color primary;
  final Color accent;
  final Color bg;
  const TierTheme({required this.primary, required this.accent, required this.bg});
}
