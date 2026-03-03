import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../config/app_theme.dart';

class EarlyYearsHomeScreen extends StatefulWidget {
  final String childName;
  final String level; // 'PP1' or 'PP2'

  const EarlyYearsHomeScreen({
    super.key,
    required this.childName,
    required this.level,
  });

  @override
  State<EarlyYearsHomeScreen> createState() => _EarlyYearsHomeScreenState();
}

class _EarlyYearsHomeScreenState extends State<EarlyYearsHomeScreen>
    with TickerProviderStateMixin {
  late AnimationController _bounceController;
  late AnimationController _starController;
  late Animation<double> _bounceAnim;
  late Animation<double> _starAnim;

  int _stars = 0; // Collected stars (gamified reward)

  final List<LearningAreaCard> _areas = [
    LearningAreaCard(
      title: 'Mathematical Activities',
      emoji: '🔢',
      color: const Color(0xFF4CAF50),
      bgColor: const Color(0xFFE8F5E9),
      description: 'Count, sort, and explore numbers!',
      activities: 6,
      completedActivities: 4,
    ),
    LearningAreaCard(
      title: 'English Activities',
      emoji: '📖',
      color: const Color(0xFF2196F3),
      bgColor: const Color(0xFFE3F2FD),
      description: 'Letters, sounds, and stories!',
      activities: 8,
      completedActivities: 5,
    ),
    LearningAreaCard(
      title: 'Kiswahili',
      emoji: '🗣️',
      color: const Color(0xFFFF9800),
      bgColor: const Color(0xFFFFF3E0),
      description: 'Hebu tujifunze Kiswahili!',
      activities: 6,
      completedActivities: 3,
    ),
    LearningAreaCard(
      title: 'Environmental Activities',
      emoji: '🌿',
      color: const Color(0xFF8BC34A),
      bgColor: const Color(0xFFF1F8E9),
      description: 'Plants, animals, and our world!',
      activities: 5,
      completedActivities: 2,
    ),
    LearningAreaCard(
      title: 'Creative Arts',
      emoji: '🎨',
      color: const Color(0xFFE91E63),
      bgColor: const Color(0xFFFCE4EC),
      description: 'Draw, paint, sing, and dance!',
      activities: 7,
      completedActivities: 6,
    ),
    LearningAreaCard(
      title: 'Religious Education',
      emoji: '🙏',
      color: const Color(0xFF9C27B0),
      bgColor: const Color(0xFFF3E5F5),
      description: 'Stories of kindness and love',
      activities: 4,
      completedActivities: 1,
    ),
  ];

  @override
  void initState() {
    super.initState();
    _bounceController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 800),
    )..repeat(reverse: true);

    _starController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 400),
    );

    _bounceAnim = Tween<double>(begin: 0.0, end: -8.0).animate(
      CurvedAnimation(parent: _bounceController, curve: Curves.easeInOut),
    );
    _starAnim = Tween<double>(begin: 1.0, end: 1.4).animate(
      CurvedAnimation(parent: _starController, curve: Curves.elasticOut),
    );
  }

  @override
  void dispose() {
    _bounceController.dispose();
    _starController.dispose();
    super.dispose();
  }

  void _onActivityTap(LearningAreaCard area) {
    setState(() => _stars++);
    _starController.forward(from: 0);

    // Show encouraging message
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text('⭐', style: TextStyle(fontSize: 64)),
            const SizedBox(height: 8),
            Text(
              'Great job! Let\'s learn!',
              style: GoogleFonts.nunito(fontSize: 22, fontWeight: FontWeight.w800),
              textAlign: TextAlign.center,
            ),
            Text(
              area.title,
              style: GoogleFonts.nunito(fontSize: 16, color: area.color),
              textAlign: TextAlign.center,
            ),
          ],
        ),
        actions: [
          Center(
            child: ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: area.color,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                minimumSize: const Size(160, 52),
              ),
              onPressed: () => Navigator.pop(ctx),
              child: Text('Let\'s Go! 🚀', style: GoogleFonts.nunito(fontSize: 18, fontWeight: FontWeight.w800, color: Colors.white)),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Theme(
      data: AppTheme.tierTheme(SchoolTier.earlyYears),
      child: Scaffold(
        body: SafeArea(
          child: CustomScrollView(
            slivers: [
              // ── App Bar ──────────────────────────────────
              SliverToBoxAdapter(
                child: Container(
                  decoration: const BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: [Color(0xFFFF6B9D), Color(0xFFFF8FAB)],
                    ),
                  ),
                  padding: const EdgeInsets.fromLTRB(20, 20, 20, 30),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Stars counter
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('Mstari', style: GoogleFonts.nunito(
                            fontSize: 22, fontWeight: FontWeight.w900, color: Colors.white,
                          )),
                          ScaleTransition(
                            scale: _starAnim,
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(20),
                              ),
                              child: Row(
                                children: [
                                  const Text('⭐', style: TextStyle(fontSize: 20)),
                                  const SizedBox(width: 4),
                                  Text('$_stars Stars',
                                    style: GoogleFonts.nunito(
                                      fontSize: 16, fontWeight: FontWeight.w800, color: const Color(0xFFFF6B9D),
                                    )),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),

                      const SizedBox(height: 20),

                      // Greeting
                      Row(
                        children: [
                          // Bouncing mascot
                          AnimatedBuilder(
                            animation: _bounceAnim,
                            builder: (context, child) => Transform.translate(
                              offset: Offset(0, _bounceAnim.value),
                              child: const Text('🦁', style: TextStyle(fontSize: 56)),
                            ),
                          ),
                          const SizedBox(width: 16),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Hello, ${widget.childName}! 👋',
                                  style: GoogleFonts.nunito(
                                    fontSize: 22, fontWeight: FontWeight.w800, color: Colors.white,
                                  )),
                                const SizedBox(height: 4),
                                Text('Ready to learn today? Pick a learning area!',
                                  style: GoogleFonts.nunito(fontSize: 14, color: Colors.white.withOpacity(0.9))),
                              ],
                            ),
                          ),
                        ],
                      ),

                      const SizedBox(height: 16),

                      // Progress bar
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Today\'s Progress',
                            style: GoogleFonts.nunito(fontSize: 14, color: Colors.white.withOpacity(0.8), fontWeight: FontWeight.w700)),
                          const SizedBox(height: 6),
                          ClipRRect(
                            borderRadius: BorderRadius.circular(8),
                            child: LinearProgressIndicator(
                              value: 0.6,
                              backgroundColor: Colors.white.withOpacity(0.3),
                              valueColor: const AlwaysStoppedAnimation<Color>(Color(0xFFFFD700)),
                              minHeight: 10,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text('3 of 5 activities done! 🎉',
                            style: GoogleFonts.nunito(fontSize: 12, color: Colors.white.withOpacity(0.8))),
                        ],
                      ),
                    ],
                  ),
                ),
              ),

              // ── Section Header ───────────────────────────
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 24, 20, 8),
                  child: Text(
                    widget.level == 'PP1' ? 'Pre-Primary 1 Learning Areas' : 'Pre-Primary 2 Learning Areas',
                    style: GoogleFonts.nunito(
                      fontSize: 18, fontWeight: FontWeight.w800, color: const Color(0xFF1A2B5F),
                    ),
                  ),
                ),
              ),

              // ── Learning Area Grid ───────────────────────
              SliverPadding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                sliver: SliverGrid(
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 2,
                    childAspectRatio: 0.85,
                    crossAxisSpacing: 12,
                    mainAxisSpacing: 12,
                  ),
                  delegate: SliverChildBuilderDelegate(
                    (context, index) => _LearningAreaTile(
                      area: _areas[index],
                      onTap: () => _onActivityTap(_areas[index]),
                    ),
                    childCount: _areas.length,
                  ),
                ),
              ),

              // Bottom padding
              const SliverToBoxAdapter(child: SizedBox(height: 24)),
            ],
          ),
        ),
      ),
    );
  }
}

class _LearningAreaTile extends StatefulWidget {
  final LearningAreaCard area;
  final VoidCallback onTap;

  const _LearningAreaTile({required this.area, required this.onTap});

  @override
  State<_LearningAreaTile> createState() => _LearningAreaTileState();
}

class _LearningAreaTileState extends State<_LearningAreaTile> with SingleTickerProviderStateMixin {
  late AnimationController _scaleCtrl;
  late Animation<double> _scaleAnim;

  @override
  void initState() {
    super.initState();
    _scaleCtrl = AnimationController(vsync: this, duration: const Duration(milliseconds: 150));
    _scaleAnim = Tween<double>(begin: 1.0, end: 0.95).animate(CurvedAnimation(parent: _scaleCtrl, curve: Curves.easeIn));
  }

  @override
  void dispose() { _scaleCtrl.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    final pct = widget.area.completedActivities / widget.area.activities;

    return ScaleTransition(
      scale: _scaleAnim,
      child: GestureDetector(
        onTapDown: (_) => _scaleCtrl.forward(),
        onTapUp: (_) { _scaleCtrl.reverse(); widget.onTap(); },
        onTapCancel: () => _scaleCtrl.reverse(),
        child: Container(
          decoration: BoxDecoration(
            color: widget.area.bgColor,
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: widget.area.color.withOpacity(0.3), width: 2),
            boxShadow: [
              BoxShadow(
                color: widget.area.color.withOpacity(0.15),
                blurRadius: 12,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Emoji icon — large touch target
                Center(
                  child: Container(
                    width: 72,
                    height: 72,
                    decoration: BoxDecoration(
                      color: widget.area.color.withOpacity(0.15),
                      shape: BoxShape.circle,
                    ),
                    child: Center(
                      child: Text(widget.area.emoji, style: const TextStyle(fontSize: 40)),
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                Text(widget.area.title,
                  style: GoogleFonts.nunito(fontSize: 13, fontWeight: FontWeight.w800, color: const Color(0xFF1A2B5F)),
                  maxLines: 2, overflow: TextOverflow.ellipsis),
                const SizedBox(height: 4),
                Text(widget.area.description,
                  style: GoogleFonts.nunito(fontSize: 11, color: Colors.black54),
                  maxLines: 2, overflow: TextOverflow.ellipsis),
                const Spacer(),
                // Progress stars
                Row(
                  children: List.generate(5, (i) => Padding(
                    padding: const EdgeInsets.only(right: 2),
                    child: Icon(
                      i < (pct * 5).round() ? Icons.star_rounded : Icons.star_outline_rounded,
                      color: const Color(0xFFFFD700),
                      size: 16,
                    ),
                  )),
                ),
                const SizedBox(height: 4),
                Text('${widget.area.completedActivities}/${widget.area.activities} done',
                  style: GoogleFonts.nunito(fontSize: 10, color: Colors.black45, fontWeight: FontWeight.w700)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class LearningAreaCard {
  final String title;
  final String emoji;
  final Color color;
  final Color bgColor;
  final String description;
  final int activities;
  final int completedActivities;

  const LearningAreaCard({
    required this.title,
    required this.emoji,
    required this.color,
    required this.bgColor,
    required this.description,
    required this.activities,
    required this.completedActivities,
  });
}
