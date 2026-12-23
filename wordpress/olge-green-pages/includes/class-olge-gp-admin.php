<?php
defined( 'ABSPATH' ) || exit;

/** Green Pages in the WordPress dashboard. */
class OLGE_GP_Admin {

	const CAP = 'edit_others_pages';

	public static function init(): void {
		add_action(
			'admin_menu',
			function () {
				add_menu_page( 'Green Pages', 'Green Pages', self::CAP, 'olge-green-pages', array( __CLASS__, 'listings' ), 'dashicons-location-alt', 26 );
				add_submenu_page( 'olge-green-pages', 'Listings', 'Listings', self::CAP, 'olge-green-pages', array( __CLASS__, 'listings' ) );
				add_submenu_page( 'olge-green-pages', 'Events and opportunities', 'Opportunities', self::CAP, 'olge-gp-opportunities', array( __CLASS__, 'opportunities' ) );
				add_submenu_page( 'olge-green-pages', 'Categories', 'Categories', self::CAP, 'olge-gp-categories', array( __CLASS__, 'categories' ) );
				add_submenu_page( 'olge-green-pages', 'Analytics', 'Analytics', self::CAP, 'olge-gp-analytics', array( __CLASS__, 'analytics' ) );
				add_submenu_page( 'olge-green-pages', 'Green Pages settings', 'Settings', 'manage_options', 'olge-gp-settings', array( __CLASS__, 'settings' ) );
			}
		);
		add_action( 'admin_post_olge_gp', array( __CLASS__, 'handle' ) );
		add_action(
			'admin_enqueue_scripts',
			function ( $hook ) {
				if ( str_contains( $hook, 'olge-g' ) ) {
					wp_enqueue_style( 'olge-gp-admin', OLGE_GP_URL . 'assets/admin.css', array(), OLGE_GP_VERSION );
				}
			}
		);
	}

	private static function open( string $title, string $button = '' ): void {
		echo '<div class="wrap gp-admin"><h1 class="wp-heading-inline">' . esc_html( $title ) . '</h1> ' . $button . '<hr class="wp-header-end">'; // phpcs:ignore WordPress.Security.EscapeOutput
		$note = get_transient( 'olge_gp_note_' . get_current_user_id() );
		if ( $note ) {
			delete_transient( 'olge_gp_note_' . get_current_user_id() );
			echo '<div class="notice notice-' . esc_attr( $note[0] ) . ' is-dismissible"><p>' . esc_html( $note[1] ) . '</p></div>';
		}
	}

	private static function form( string $do, string $attrs = '' ): string {
		return '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" ' . $attrs . '><input type="hidden" name="action" value="olge_gp"><input type="hidden" name="gp_do" value="' . esc_attr( $do ) . '">' . wp_nonce_field( 'olge_gp', '_wpnonce', true, false );
	}

	private static function broken( $r ): bool {
		if ( ! is_wp_error( $r ) ) {
			return false;
		}
		echo '<div class="notice notice-error"><p>' . esc_html( $r->get_error_message() ) . '</p></div></div>';
		return true;
	}

	/** Every change comes through here. */
	public static function handle(): void {
		if ( ! current_user_can( self::CAP ) ) {
			wp_die( 'You do not have access to Green Pages.', 403 );
		}
		check_admin_referer( 'olge_gp' );
		$do   = sanitize_key( $_POST['gp_do'] ?? '' );
		$back = wp_get_referer() ?: admin_url( 'admin.php?page=olge-green-pages' );
		$r    = array();
		$ok   = 'Saved.';
		$ids  = array_map( 'intval', (array) ( $_POST['ids'] ?? array() ) );
		switch ( $do ) {
			case 'bulk':
				$what = sanitize_key( $_POST['bulk'] ?? '' );
				if ( ! $ids || ! $what ) {
					$r = new WP_Error( 'x', 'Tick at least one listing and choose an action.' );
					break;
				}
				$r  = OLGE_GP_Data::call( 'admin_bulk', array( 'do' => $what, 'ids' => $ids ) );
				$ok = is_wp_error( $r ) ? '' : sprintf( '%d listing(s) changed.', $r['changed'] );
				break;
			case 'listing':
				$id              = (int) ( $_POST['id'] ?? 0 );
				list( $d, $err ) = OLGE_GP_Form::clean( $_POST, 'admin' ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- cleaned inside.
				$logo            = $err ? '' : OLGE_GP_Form::logo( $_FILES['logo'] ?? null ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
				if ( is_wp_error( $logo ) ) {
					$err[] = $logo->get_error_message();
				}
				if ( $err ) {
					$r = new WP_Error( 'x', implode( ' ', $err ) );
					break;
				}
				if ( $logo ) {
					$d['logo_url'] = $logo;
				} elseif ( ! empty( $_POST['remove_logo'] ) ) {
					$d['logo_url'] = '';
				}
				$old = $id ? OLGE_GP_Data::call( 'admin_get', array( 'id' => $id ) ) : array();
				if ( is_wp_error( $old ) ) {
					$r = $old;
					break;
				}
				if ( ! $id || $d['city'] !== (string) ( $old['city'] ?? '' ) || $d['country'] !== ( $old['country'] ?? '' ) ) {
					list( $d['lat'], $d['lng'] ) = OLGE_GP_Data::geocode( $d['city'], $d['country'] );
				}
				$status = sanitize_key( $_POST['status'] ?? '' );
				if ( in_array( $status, array( 'pending', 'approved', 'rejected' ), true ) ) {
					$d['status'] = $status;
				}
				$d['featured'] = ! empty( $_POST['featured'] );
				if ( ! $id ) {
					$d['source'] = 'admin';
				}
				$r = OLGE_GP_Data::call( 'admin_save', array( 'id' => $id ?: null, 'data' => $d ) );
				if ( is_wp_error( $r ) && str_contains( $r->get_error_message(), 'listings_domain_live' ) ) {
					$r = new WP_Error( 'x', 'Another listing already uses this website.' );
				} elseif ( ! is_wp_error( $r ) ) {
					$back = admin_url( 'admin.php?page=olge-green-pages&edit=' . (int) $r['id'] );
				}
				break;
			case 'category':
				$name   = sanitize_text_field( wp_unslash( $_POST['name'] ?? '' ) );
				$parent = sanitize_text_field( wp_unslash( $_POST['parent'] ?? '' ) );
				$r      = $name && $parent ? OLGE_GP_Data::call( 'admin_category_save', array( 'id' => (int) ( $_POST['id'] ?? 0 ) ?: null, 'name' => $name, 'parent' => $parent ) ) : new WP_Error( 'x', 'Enter both a group and a name.' );
				break;
			case 'category_delete':
				$r  = OLGE_GP_Data::call( 'admin_category_delete', array( 'id' => (int) ( $_POST['id'] ?? 0 ) ) );
				$ok = 'Category deleted.';
				if ( ! is_wp_error( $r ) && isset( $r['error'] ) ) {
					$r = new WP_Error( 'x', 'Listings still use this category. Move them first.' );
				}
				break;
			case 'opp':
				$set = sanitize_key( $_POST['set'] ?? '' );
				$r   = in_array( $set, array( 'approved', 'rejected', 'delete' ), true ) ? OLGE_GP_Data::call( 'admin_opp_set', array( 'id' => (int) ( $_POST['id'] ?? 0 ), 'do' => $set ) ) : new WP_Error( 'x', 'Choose an action.' );
				break;
			case 'finder':
				$r  = OLGE_GP_Finder::run( sanitize_text_field( wp_unslash( $_POST['topic'] ?? '' ) ) );
				$ok = is_wp_error( $r ) ? '' : sprintf( 'The finder added %d listing(s). %s', $r['added'], implode( ', ', $r['names'] ?? array() ) );
				break;
			case 'settings':
				if ( ! current_user_can( 'manage_options' ) ) {
					wp_die( 'Only an administrator can change settings.', 403 );
				}
				$s                 = OLGE_GP_Data::settings();
				$s['notify']       = sanitize_email( wp_unslash( $_POST['notify'] ?? '' ) );
				$s['preview']      = empty( $_POST['preview'] ) ? 0 : 1;
				$s['finder']       = empty( $_POST['finder'] ) ? 0 : 1;
				$s['show_opps']    = empty( $_POST['show_opps'] ) ? 0 : 1;
				$s['show_cases']   = empty( $_POST['show_cases'] ) ? 0 : 1;
				$s['finder_limit'] = max( 1, min( 20, (int) ( $_POST['finder_limit'] ?? 5 ) ) );
				$s['page_id']      = (int) ( $_POST['page_id'] ?? 0 );
				update_option( OLGE_GP_Data::OPTION, $s, false );
				break;
			default:
				$r = new WP_Error( 'x', 'Unknown action.' );
		}
		OLGE_GP_Data::refresh();
		set_transient( 'olge_gp_note_' . get_current_user_id(), is_wp_error( $r ) ? array( 'error', $r->get_error_message() ) : array( 'success', $ok ), 60 );
		wp_safe_redirect( $back );
		exit;
	}

	public static function listings(): void {
		if ( isset( $_GET['edit'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			self::edit( (int) $_GET['edit'] ); // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}
		$status = sanitize_key( $_GET['status'] ?? 'pending' ); // phpcs:ignore WordPress.Security.NonceVerification
		$q      = sanitize_text_field( wp_unslash( $_GET['s'] ?? '' ) ); // phpcs:ignore WordPress.Security.NonceVerification
		$page   = max( 1, (int) ( $_GET['paged'] ?? 1 ) ); // phpcs:ignore WordPress.Security.NonceVerification
		$base   = admin_url( 'admin.php?page=olge-green-pages' );
		self::open( 'Green Pages listings', '<a class="page-title-action" href="' . esc_url( $base . '&edit=0' ) . '">Add listing</a>' );
		$r = OLGE_GP_Data::call( 'admin_list', array( 'status' => $status, 'q' => $q, 'page' => $page ) );
		if ( self::broken( $r ) ) {
			return;
		}
		echo '<ul class="subsubsub">';
		foreach ( array( 'pending' => 'Waiting for review', 'approved' => 'Published', 'rejected' => 'Rejected' ) as $k => $label ) {
			echo '<li><a href="' . esc_url( $base . '&status=' . $k ) . '"' . ( $k === $status ? ' class="current" aria-current="page"' : '' ) . '>' . esc_html( $label ) . ' <span class="count">(' . (int) ( $r['counts'][ $k ] ?? 0 ) . ')</span></a></li> ';
		}
		echo '</ul><form class="gp-adminsearch"><input type="hidden" name="page" value="olge-green-pages"><input type="hidden" name="status" value="' . esc_attr( $status ) . '"><label class="screen-reader-text" for="gp-s">Search listings</label><input id="gp-s" type="search" name="s" value="' . esc_attr( $q ) . '" placeholder="Name or country"> <button class="button">Search</button></form>';
		echo self::form( 'bulk' ); // phpcs:ignore WordPress.Security.EscapeOutput
		$acts = array( 'approved' => 'Approve and publish', 'rejected' => 'Reject', 'pending' => 'Move back to review', 'feature' => 'Feature', 'unfeature' => 'Stop featuring', 'delete' => 'Delete for good' );
		unset( $acts[ $status ] );
		echo '<div class="tablenav top"><select name="bulk" aria-label="Action for ticked listings"><option value="">Choose an action</option>';
		foreach ( $acts as $k => $a ) {
			echo '<option value="' . esc_attr( $k ) . '">' . esc_html( $a ) . '</option>';
		}
		echo '</select> <button class="button" onclick="return this.form.bulk.value !== \'delete\' || confirm(\'Delete the ticked listings for good?\')">Apply</button></div>';
		echo '<table class="wp-list-table widefat striped"><thead><tr><td class="check-column"><input type="checkbox" aria-label="Tick all"></td><th>Organisation</th><th>Place</th><th>Type and offering</th><th>Added</th></tr></thead><tbody>';
		foreach ( $r['items'] as $l ) {
			echo '<tr><th class="check-column"><input type="checkbox" name="ids[]" value="' . (int) $l['id'] . '" aria-label="Tick ' . esc_attr( $l['name'] ) . '"></th><td><strong><a href="' . esc_url( $base . '&edit=' . (int) $l['id'] ) . '">' . esc_html( $l['name'] ) . '</a></strong>' . ( $l['featured'] ? ' <span class="gp-tag">Featured</span>' : '' ) . '<br><span class="description">' . esc_html( wp_html_excerpt( $l['description'], 110, '…' ) ) . '</span><br>';
			if ( $l['website'] ) {
				echo '<a href="' . esc_url( $l['website'] ) . '" target="_blank" rel="noopener">Website</a> ';
			}
			if ( 'approved' === $l['status'] ) {
				echo '| <a href="' . esc_url( OLGE_GP_Data::listing_url( $l['slug'] ) ) . '" target="_blank">View listing</a>';
			}
			$from = array( 'submission' => 'Submitted', 'curated' => 'Added by OLGE', 'wikidata' => 'Daily finder', 'alpha' => 'From the alpha', 'admin' => 'Added by OLGE' );
			echo '</td><td>' . esc_html( implode( ', ', array_filter( array( $l['city'], $l['country'] ) ) ) ) . '</td><td>' . esc_html( implode( ', ', array_filter( array( $l['org_type'], $l['offering_type'] ) ) ) ) . '</td><td>' . esc_html( mysql2date( 'j M Y', $l['created_at'] ) ) . '<br><span class="description">' . esc_html( $from[ $l['source'] ] ?? $l['source'] ) . '</span></td></tr>';
		}
		if ( ! $r['items'] ) {
			echo '<tr><td colspan="5">' . ( 'pending' === $status ? 'Nothing is waiting for review.' : 'No listings here.' ) . '</td></tr>';
		}
		echo '</tbody></table></form>';
		$pages = paginate_links( array( 'total' => (int) ceil( $r['total'] / 50 ), 'current' => $page, 'base' => add_query_arg( 'paged', '%#%' ), 'format' => '' ) );
		echo $pages ? '<div class="tablenav"><div class="tablenav-pages">' . $pages . '</div></div>' : ''; // phpcs:ignore WordPress.Security.EscapeOutput
		echo '</div>';
	}

	private static function edit( int $id ): void {
		$l = $id ? OLGE_GP_Data::call( 'admin_get', array( 'id' => $id ) ) : array( 'status' => 'approved' );
		self::open( $id ? 'Edit listing' : 'Add listing' );
		if ( self::broken( $l ) ) {
			return;
		}
		if ( ! $l ) {
			echo '<p>This listing no longer exists.</p></div>';
			return;
		}
		echo self::form( 'listing', 'enctype="multipart/form-data" class="gp-form"' ) . '<input type="hidden" name="id" value="' . (int) $id . '">'; // phpcs:ignore WordPress.Security.EscapeOutput
		OLGE_GP_Form::fields( $l, 'admin' );
		if ( ! empty( $l['logo_url'] ) ) {
			echo '<p><img src="' . esc_url( $l['logo_url'] ) . '" alt="Current logo" height="48"> <label><input type="checkbox" name="remove_logo" value="1"> Remove this logo</label></p>';
		}
		echo '<p><label>Status <select name="status">';
		foreach ( array( 'pending' => 'Waiting for review', 'approved' => 'Published', 'rejected' => 'Rejected' ) as $k => $t ) {
			echo '<option value="' . esc_attr( $k ) . '"' . selected( $l['status'], $k, false ) . '>' . esc_html( $t ) . '</option>';
		}
		echo '</select></label> &nbsp; <label><input type="checkbox" name="featured" value="1"' . checked( ! empty( $l['featured'] ), true, false ) . '> Featured</label></p>';
		submit_button( $id ? 'Save changes' : 'Add listing' );
		echo '</form><p><a href="' . esc_url( admin_url( 'admin.php?page=olge-green-pages&status=' . $l['status'] ) ) . '">Back to listings</a></p></div>';
	}

	public static function opportunities(): void {
		self::open( 'Events and opportunities' );
		$r = OLGE_GP_Data::call( 'admin_opps' );
		if ( self::broken( $r ) ) {
			return;
		}
		echo '<p>Visitors see a post once you approve it. Posts disappear from the page after their date passes.</p><table class="widefat striped"><thead><tr><th>Post</th><th>Dates</th><th>Sent by</th><th>Status</th><th></th></tr></thead><tbody>';
		foreach ( $r as $o ) {
			echo '<tr><td><strong><a href="' . esc_url( $o['url'] ) . '" target="_blank" rel="noopener">' . esc_html( $o['title'] ) . '</a></strong> <span class="gp-tag">' . esc_html( $o['kind'] ) . '</span><br>' . esc_html( $o['description'] ) . '</td><td>' . esc_html( ( $o['starts_on'] ? 'On ' . $o['starts_on'] : '' ) . ( $o['deadline'] ? ' Apply by ' . $o['deadline'] : '' ) ) . '</td><td>' . esc_html( $o['organisation'] . ' ' . $o['email'] ) . '</td><td>' . esc_html( ucfirst( $o['status'] ) ) . '</td><td>';
			foreach ( array( 'approved' => 'Approve', 'rejected' => 'Reject', 'delete' => 'Delete' ) as $k => $t ) {
				if ( $k !== $o['status'] ) {
					echo self::form( 'opp', 'class="gp-inline"' ) . '<input type="hidden" name="id" value="' . (int) $o['id'] . '"><button class="button button-small" name="set" value="' . esc_attr( $k ) . '">' . esc_html( $t ) . '</button></form> '; // phpcs:ignore WordPress.Security.EscapeOutput
				}
			}
			echo '</td></tr>';
		}
		echo $r ? '' : '<tr><td colspan="5">Nothing has been posted yet.</td></tr>';
		echo '</tbody></table></div>';
	}

	public static function categories(): void {
		self::open( 'Categories' );
		$r = OLGE_GP_Data::call( 'admin_categories' );
		if ( self::broken( $r ) ) {
			return;
		}
		echo '<h2>Add a category</h2>' . self::form( 'category' ) . '<input name="parent" list="gp-groups" placeholder="Group" aria-label="Group" required> <input name="name" placeholder="Category" aria-label="Category" required> <button class="button button-primary">Add</button></form><datalist id="gp-groups">'; // phpcs:ignore WordPress.Security.EscapeOutput
		foreach ( array_unique( array_column( $r, 'parent' ) ) as $g ) {
			echo '<option value="' . esc_attr( $g ) . '">';
		}
		echo '</datalist><h2>All categories</h2><table class="widefat striped"><thead><tr><th>Group and category</th><th>Listings</th><th></th></tr></thead><tbody>';
		foreach ( $r as $c ) {
			echo '<tr><td>' . self::form( 'category', 'class="gp-inline"' ) . '<input type="hidden" name="id" value="' . (int) $c['id'] . '"><input name="parent" value="' . esc_attr( $c['parent'] ) . '" aria-label="Group" size="28"> <input name="name" value="' . esc_attr( $c['name'] ) . '" aria-label="Category" size="28"> <button class="button button-small">Save</button></form></td><td>' . (int) $c['used'] . '</td><td>'; // phpcs:ignore WordPress.Security.EscapeOutput
			if ( ! $c['used'] ) {
				echo self::form( 'category_delete', 'class="gp-inline"' ) . '<input type="hidden" name="id" value="' . (int) $c['id'] . '"><button class="button button-small" onclick="return confirm(\'Delete this category?\')">Delete</button></form>'; // phpcs:ignore WordPress.Security.EscapeOutput
			}
			echo '</td></tr>';
		}
		echo '</tbody></table></div>';
	}

	public static function analytics(): void {
		self::open( 'Green Pages analytics' );
		$r = OLGE_GP_Data::call( 'admin_stats' );
		if ( self::broken( $r ) ) {
			return;
		}
		$tiles = array(
			'Published listings'     => $r['by_status']['approved'] ?? 0,
			'Waiting for review'     => $r['by_status']['pending'] ?? 0,
			'Countries'              => count( $r['by_country'] ),
			'Searches, last 30 days' => $r['searches_30d'],
		);
		echo '<div class="gp-tiles">';
		foreach ( $tiles as $k => $n ) {
			echo '<div><strong>' . esc_html( number_format_i18n( $n ) ) . '</strong>' . esc_html( $k ) . '</div>';
		}
		echo '</div><div class="gp-charts">';
		foreach ( array( 'by_country' => 'Listings by country', 'by_category' => 'Listings by category group', 'by_sdg' => 'Listings by SDG', 'by_month' => 'Listings added by month', 'searches' => 'Top searches, last 90 days' ) as $k => $title ) {
			$rows = 'by_month' === $k ? array_reverse( $r[ $k ] ) : $r[ $k ];
			$max  = max( 1, ...array_map( fn( $x ) => (int) $x['c'], $rows ?: array( array( 'c' => 1 ) ) ) );
			echo '<section><h2>' . esc_html( $title ) . '</h2><table>';
			foreach ( $rows as $x ) {
				$zero = 'searches' === $k && 0 === $x['fewest'] ? ' <em>(found nothing)</em>' : '';
				echo '<tr><th scope="row">' . esc_html( $x['label'] ) . $zero . '</th><td><span style="width:' . (int) round( 100 * $x['c'] / $max ) . '%"></span></td><td>' . (int) $x['c'] . '</td></tr>'; // phpcs:ignore WordPress.Security.EscapeOutput
			}
			echo $rows ? '' : '<tr><td>No data yet.</td></tr>';
			echo '</table></section>';
		}
		echo '</div><h2>Daily finder</h2>' . self::form( 'finder' ) . '<label>Topic <select name="topic">'; // phpcs:ignore WordPress.Security.EscapeOutput
		foreach ( array_keys( OLGE_GP_Finder::TOPICS ) as $t ) {
			echo '<option>' . esc_html( $t ) . '</option>';
		}
		echo '</select></label> <button class="button">Run now</button></form><table class="widefat striped"><thead><tr><th>When</th><th>Topic</th><th>New candidates</th><th>Added</th><th>Note</th></tr></thead><tbody>';
		foreach ( $r['finder'] as $f ) {
			echo '<tr><td>' . esc_html( wp_date( 'j M Y H:i', strtotime( $f['ran_at'] ) ) ) . '</td><td>' . esc_html( $f['topic'] ) . '</td><td>' . (int) $f['seen'] . '</td><td>' . (int) $f['added'] . '</td><td>' . esc_html( $f['note'] ) . '</td></tr>';
		}
		echo $r['finder'] ? '' : '<tr><td colspan="5">The finder has not run yet.</td></tr>';
		$ping = get_option( 'olge_gp_last_ping' );
		echo '</tbody></table><p>Last database keep-awake request: ' . esc_html( $ping ? wp_date( 'j M Y H:i', $ping[0] ) . ' (' . $ping[1] . ')' : 'not yet' ) . '</p></div>';
	}

	public static function settings(): void {
		$s = OLGE_GP_Data::settings();
		self::open( 'Green Pages settings' );
		echo self::form( 'settings' ); // phpcs:ignore WordPress.Security.EscapeOutput
		?>
		<table class="form-table">
			<tr><th><label for="gp-page">Directory page</label></th><td><?php wp_dropdown_pages( array( 'name' => 'page_id', 'id' => 'gp-page', 'selected' => (int) $s['page_id'], 'show_option_none' => 'Choose a page', 'post_status' => array( 'publish', 'private', 'draft' ) ) ); ?><p class="description">The page that holds the shortcode [olge_green_pages].</p></td></tr>
			<tr><th>Tabs</th><td><label><input type="checkbox" name="show_opps" value="1" <?php checked( $s['show_opps'], 1 ); ?>> Show Events and opportunities</label><br><label><input type="checkbox" name="show_cases" value="1" <?php checked( $s['show_cases'], 1 ); ?>> Show Case studies</label></td></tr>
			<tr><th>Preview</th><td><label><input type="checkbox" name="preview" value="1" <?php checked( $s['preview'], 1 ); ?>> Ask search engines not to list the directory and its listing pages</label></td></tr>
			<tr><th><label for="gp-notify">Send alerts to</label></th><td><input id="gp-notify" type="email" class="regular-text" name="notify" value="<?php echo esc_attr( $s['notify'] ); ?>"><p class="description">New submissions, owner edits and opportunities.</p></td></tr>
			<tr><th>Daily finder</th><td><label><input type="checkbox" name="finder" value="1" <?php checked( $s['finder'], 1 ); ?>> Look for new organisations every day</label><br><label>Add at most <input type="number" name="finder_limit" min="1" max="20" value="<?php echo (int) $s['finder_limit']; ?>"> a day</label></td></tr>
			<tr><th>Database</th><td><?php echo $s['url'] && $s['token'] ? 'Connected' : 'Not connected'; ?></td></tr>
		</table>
		<?php
		submit_button( 'Save settings' );
		echo '</form></div>';
	}
}
