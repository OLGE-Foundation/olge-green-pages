<?php
/**
 * Plugin Name: OLGE Green Pages
 * Description: The Green Pages sustainability directory, built into the site. Use the shortcode [olge_green_pages].
 * Version: 2.0.1
 * Requires PHP: 8.0
 * Author: OLGE Foundation
 * License: GPL-2.0-or-later
 */

defined( 'ABSPATH' ) || exit;

define( 'OLGE_GP_VERSION', '2.0.1' );
define( 'OLGE_GP_DIR', plugin_dir_path( __FILE__ ) );
define( 'OLGE_GP_URL', plugin_dir_url( __FILE__ ) );

require OLGE_GP_DIR . 'includes/class-olge-gp-data.php';
require OLGE_GP_DIR . 'includes/class-olge-gp-form.php';
require OLGE_GP_DIR . 'includes/class-olge-gp-public.php';
require OLGE_GP_DIR . 'includes/class-olge-gp-rest.php';
require OLGE_GP_DIR . 'includes/class-olge-gp-finder.php';

OLGE_GP_Public::init();
OLGE_GP_Rest::init();
OLGE_GP_Finder::init();

if ( is_admin() ) {
	require OLGE_GP_DIR . 'includes/class-olge-gp-admin.php';
	OLGE_GP_Admin::init();
}

register_activation_hook(
	__FILE__,
	function () {
		OLGE_GP_Public::routes();
		flush_rewrite_rules( false );
		OLGE_GP_Finder::schedule();
	}
);

register_deactivation_hook(
	__FILE__,
	function () {
		wp_clear_scheduled_hook( OLGE_GP_Finder::DAILY );
		wp_clear_scheduled_hook( OLGE_GP_Finder::PING );
		flush_rewrite_rules( false );
	}
);
