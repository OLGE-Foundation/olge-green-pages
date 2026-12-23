<?php
defined( 'ABSPATH' ) || exit;

/** The directory page, the page of each listing and the owner's edit page. */
class OLGE_GP_Public {

	private static ?array $listing = null;

	public static function init(): void {
		add_action( 'init', array( __CLASS__, 'routes' ) );
		add_filter( 'query_vars', fn( $v ) => array_merge( $v, array( 'gp_listing', 'gp_edit', 'gp_sitemap' ) ) );
		add_action( 'template_redirect', array( __CLASS__, 'route' ), 1 );
		add_shortcode( 'olge_green_pages', array( __CLASS__, 'directory' ) );
		add_action( 'wp_enqueue_scripts', array( __CLASS__, 'assets' ) );
		add_filter( 'wp_robots', array( __CLASS__, 'robots' ), 99 );
		add_filter( 'wpseo_robots', array( __CLASS__, 'yoast_robots' ) );
		add_filter( 'wpseo_sitemap_index', array( __CLASS__, 'sitemap_index' ) );
		add_filter( 'wpseo_exclude_from_sitemap_by_post_ids', array( __CLASS__, 'sitemap_exclude' ) );
	}

	public static function routes(): void {
		add_rewrite_rule( '^listing/([a-z0-9-]+)/?$', 'index.php?gp_listing=$matches[1]', 'top' );
		add_rewrite_rule( '^listing-edit/?$', 'index.php?gp_edit=1', 'top' );
		add_rewrite_rule( '^green-pages-listings\.xml$', 'index.php?gp_sitemap=1', 'top' );
	}

	private static function is_ours(): bool {
		$page = (int) OLGE_GP_Data::settings()['page_id'];
		return get_query_var( 'gp_listing' ) || get_query_var( 'gp_edit' ) || ( $page && is_page( $page ) );
	}

	private static function hide_from_search(): bool {
		return self::is_ours() && ( OLGE_GP_Data::settings()['preview'] || get_query_var( 'gp_edit' ) );
	}

	public static function robots( array $r ): array {
		return self::hide_from_search() ? array( 'noindex' => true, 'nofollow' => true ) : $r;
	}

	public static function yoast_robots( $r ) {
		return self::hide_from_search() ? 'noindex, nofollow' : $r;
	}

	public static function sitemap_exclude( $ids ) {
		$s = OLGE_GP_Data::settings();
		return $s['preview'] && $s['page_id'] ? array_merge( (array) $ids, array( (int) $s['page_id'] ) ) : $ids;
	}

	public static function sitemap_index( $xml ) {
		if ( OLGE_GP_Data::settings()['preview'] ) {
			return $xml;
		}
		return $xml . '<sitemap><loc>' . esc_url( home_url( '/green-pages-listings.xml' ) ) . '</loc></sitemap>';
	}

	public static function assets(): void {
		if ( ! self::is_ours() ) {
			return;
		}
		$v = OLGE_GP_VERSION;
		wp_enqueue_style( 'olge-gp', OLGE_GP_URL . 'assets/green-pages.css', array(), $v );
		$page = (int) OLGE_GP_Data::settings()['page_id'];
		if ( ! get_query_var( 'gp_edit' ) ) {
			wp_enqueue_style( 'olge-gp-leaflet', OLGE_GP_URL . 'assets/vendor/leaflet.css', array(), '1.9.4' );
			wp_enqueue_script( 'olge-gp-leaflet', OLGE_GP_URL . 'assets/vendor/leaflet.js', array(), '1.9.4', true );
			if ( $page && is_page( $page ) ) {
				wp_enqueue_style( 'olge-gp-cluster', OLGE_GP_URL . 'assets/vendor/MarkerCluster.css', array(), '1.5.3' );
				wp_enqueue_script( 'olge-gp-cluster', OLGE_GP_URL . 'assets/vendor/leaflet.markercluster.js', array( 'olge-gp-leaflet' ), '1.5.3', true );
			}
		}
		wp_enqueue_script( 'olge-gp', OLGE_GP_URL . 'assets/green-pages.js', array(), $v, true );
	}

	/** Browser settings. Holds nothing secret. */
	private static function config( array $extra = array() ): void {
		echo '<script type="application/json" id="gp-config">' . wp_json_encode( $extra + array( 'api' => rest_url( 'olge-gp/v1/' ), 'listingBase' => home_url( '/listing/' ) ), JSON_HEX_TAG | JSON_HEX_AMP ) . '</script>';
	}

	// Listing and edit routes -------------------------------------------------

	public static function route(): void {
		if ( get_query_var( 'gp_sitemap' ) ) {
			self::sitemap();
		}
		$slug = (string) get_query_var( 'gp_listing' );
		$edit = (bool) get_query_var( 'gp_edit' );
		if ( ! $slug && ! $edit ) {
			return;
		}
		if ( $slug ) {
			self::$listing = OLGE_GP_Data::find( $slug );
			if ( ! self::$listing ) {
				global $wp_query;
				$wp_query->set_404();
				status_header( 404 );
				nocache_headers();
				return; // The theme's own 404 page takes over.
			}
			do_action( 'litespeed_tag_add', 'olge_gp' );
		} else {
			nocache_headers();
			header( 'Referrer-Policy: no-referrer' );
			do_action( 'litespeed_control_set_nocache', 'personal edit link' );
		}
		global $wp_query;
		$wp_query->is_home = false;
		$wp_query->is_404  = false;
		status_header( 200 );

		$title = $edit ? 'Edit your listing' : self::$listing['name'] . ' | Green Pages';
		$desc  = $edit ? '' : wp_html_excerpt( preg_replace( '/\s+/', ' ', self::$listing['description'] ), 155, '…' );
		$url   = $edit ? home_url( '/listing-edit/' ) : OLGE_GP_Data::listing_url( $slug );
		$full  = $title . ' | OLGE';
		add_filter( 'pre_get_document_title', fn() => $full, 99 );
		add_filter( 'body_class', fn( $c ) => array_merge( array_diff( $c, array( 'home', 'blog' ) ), array( 'gp-page' ) ) );
		if ( defined( 'WPSEO_VERSION' ) ) {
			// Yoast describes this address as the blog, so its tags are replaced by ours.
			add_action( 'wp_head', fn() => remove_all_actions( 'wpseo_head' ), 0 );
		}
		remove_action( 'wp_head', 'rel_canonical' );
		add_action(
			'wp_head',
			function () use ( $full, $desc, $url, $edit ) {
				if ( defined( 'WPSEO_VERSION' ) ) { // Yoast prints the title itself, inside the tags removed above.
					echo '<title>' . esc_html( $full ) . '</title>' . "\n";
				}
				if ( $edit ) {
					return;
				}
				$l = self::$listing;
				echo '<meta name="description" content="' . esc_attr( $desc ) . '">' . "\n";
				echo '<link rel="canonical" href="' . esc_url( $url ) . '">' . "\n";
				foreach ( array( 'og:type' => 'website', 'og:title' => $full, 'og:description' => $desc, 'og:url' => $url, 'og:image' => (string) $l['logo_url'] ) as $p => $c ) {
					if ( $c ) {
						echo '<meta property="' . esc_attr( $p ) . '" content="' . esc_attr( $c ) . '">' . "\n";
					}
				}
				$ld = array_filter(
					array(
						'@context'    => 'https://schema.org',
						'@type'       => 'Organization',
						'name'        => $l['name'],
						'description' => $l['description'],
						'url'         => $l['website'],
						'logo'        => $l['logo_url'],
						'email'       => $l['email'],
						'telephone'   => $l['phone'],
						'sameAs'      => array_values( array_filter( array( $l['linkedin'], $l['social'] ) ) ),
						'address'     => array_filter( array( '@type' => 'PostalAddress', 'addressLocality' => $l['city'], 'addressCountry' => $l['country'] ) ),
					)
				);
				echo '<script type="application/ld+json">' . wp_json_encode( $ld, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES ) . '</script>' . "\n";
			},
			2
		);
		get_header();
		echo '<main class="gp gp-single"><div class="gp-band"' . self::band_style() . '></div><p class="gp-back"><a href="' . esc_url( OLGE_GP_Data::directory_url() ) . '">&larr; All listings</a></p>';
		$edit ? self::edit_page() : self::listing_page( self::$listing );
		echo '</main>';
		get_footer();
		exit;
	}

	private static function sitemap(): void {
		if ( OLGE_GP_Data::settings()['preview'] ) {
			status_header( 404 );
			exit;
		}
		header( 'Content-Type: application/xml; charset=UTF-8' );
		echo '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
		foreach ( OLGE_GP_Data::directory()['listings'] as $l ) {
			echo '<url><loc>' . esc_url( OLGE_GP_Data::listing_url( $l['slug'] ) ) . '</loc><lastmod>' . esc_html( substr( $l['updated_at'], 0, 10 ) ) . '</lastmod></url>';
		}
		echo '</urlset>';
		exit;
	}

	// Pieces ------------------------------------------------------------------

	public static function badges( array $l ): string {
		$h = '';
		foreach ( array(
			'featured'         => array( 'Featured', 'Chosen by OLGE to appear first' ),
			'email_verified'   => array( 'Email verified', 'The owner confirmed this email address' ),
			'website_verified' => array( 'Website verified', 'The owner\'s confirmed email is at this website\'s address' ),
			'profile_complete' => array( 'Profile complete', 'All the main details are filled in' ),
		) as $k => $b ) {
			if ( ! empty( $l[ $k ] ) ) {
				$h .= '<span class="gp-badge gp-badge-' . esc_attr( str_replace( '_', '-', $k ) ) . '" title="' . esc_attr( $b[1] ) . '">' . esc_html( $b[0] ) . '</span>';
			}
		}
		return $h ? '<div class="gp-badges">' . $h . '</div>' : '';
	}

	public static function logo( array $l ): string {
		if ( $l['logo_url'] ) {
			return '<img class="gp-logo" src="' . esc_url( $l['logo_url'] ) . '" alt="" width="48" height="48" loading="lazy" referrerpolicy="no-referrer">';
		}
		return '<span class="gp-logo" aria-hidden="true">' . esc_html( mb_strtoupper( mb_substr( preg_replace( '/[^\p{L}\p{N}]+/u', '', $l['name'] ), 0, 1 ) ) ) . '</span>';
	}

	private static function place( array $l ): string {
		return implode( ', ', array_unique( array_filter( array( $l['city'], $l['country'] ) ) ) );
	}

	/** The photo behind the menu on listing pages, when one is set. */
	private static function band_style(): string {
		$img = OLGE_GP_Data::settings()['band_image'];
		return $img ? ' style="--gp-band:url(' . esc_url( $img ) . ')"' : '';
	}

	private static function listing_page( array $l ): void {
		$cats = OLGE_GP_Data::categories_by_id();
		$sdgs = array_column( OLGE_GP_Data::directory()['sdgs'], 'name', 'id' );
		$rows = array();
		if ( $l['website'] ) {
			$rows['Website'] = '<a href="' . esc_url( $l['website'] ) . '" target="_blank" rel="noopener nofollow">' . esc_html( preg_replace( '~^https?://(www\.)?|/$~', '', $l['website'] ) ) . '</a>';
		}
		if ( $l['email'] ) {
			$rows['Email'] = '<a href="mailto:' . esc_attr( antispambot( $l['email'], 1 ) ) . '">' . antispambot( esc_html( $l['email'] ) ) . '</a>';
		}
		if ( $l['phone'] ) {
			$rows['Phone'] = '<a href="tel:' . esc_attr( preg_replace( '/[^0-9+]/', '', $l['phone'] ) ) . '">' . esc_html( $l['phone'] ) . '</a>';
		}
		if ( $l['contact_person'] ) {
			$rows['Contact'] = esc_html( $l['contact_person'] );
		}
		foreach ( array( 'linkedin' => 'LinkedIn', 'social' => 'Social media' ) as $k => $name ) {
			if ( $l[ $k ] ) {
				$rows[ $name ] = '<a href="' . esc_url( $l[ $k ] ) . '" target="_blank" rel="noopener nofollow">Open profile</a>';
			}
		}
		$rows['Location'] = esc_html( implode( ', ', array_unique( array_filter( array( $l['city'], $l['country'], $l['region'] ) ) ) ) );
		if ( $l['org_type'] ) {
			$rows['Type'] = esc_html( $l['org_type'] );
		}
		if ( $l['offering_type'] ) {
			$rows['Main offering'] = esc_html( $l['offering_type'] );
		}
		$chips = fn( $items ) => '<ul class="gp-chips"><li>' . implode( '</li><li>', array_map( 'esc_html', $items ) ) . '</li></ul>';
		self::config();
		?>
		<div class="gp-single-grid">
			<article class="gp-card-lg">
				<header class="gp-title">
					<?php echo self::logo( $l ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
					<div><h1><?php echo esc_html( $l['name'] ); ?></h1><p><?php echo esc_html( self::place( $l ) ); ?></p></div>
				</header>
				<?php echo self::badges( $l ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
				<div class="gp-desc"><?php echo wp_kses_post( wpautop( esc_html( $l['description'] ) ) ); ?></div>
				<h2>Categories</h2>
				<?php
				echo $chips( array_filter( array_map( fn( $i ) => $cats[ $i ]['name'] ?? '', $l['category_ids'] ) ) ); // phpcs:ignore WordPress.Security.EscapeOutput
				if ( $l['sdgs'] ) {
					echo '<h2>Sustainable Development Goals</h2>' . $chips( array_map( fn( $i ) => $i . '. ' . ( $sdgs[ $i ] ?? '' ), $l['sdgs'] ) ); // phpcs:ignore WordPress.Security.EscapeOutput
				}
				if ( $l['seeking'] ) {
					echo '<h2>Looking for</h2>' . $chips( $l['seeking'] ); // phpcs:ignore WordPress.Security.EscapeOutput
				}
				if ( $l['case_studies'] ) {
					echo '<h2>Case studies</h2><ul class="gp-links">';
					foreach ( $l['case_studies'] as $c ) {
						echo '<li><a href="' . esc_url( $c['url'] ) . '" target="_blank" rel="noopener nofollow">' . esc_html( $c['title'] ) . '</a> <span>' . esc_html( $c['kind'] ) . '</span></li>';
					}
					echo '</ul>';
				}
				?>
			</article>
			<aside>
				<div class="gp-card-lg"><h2>Contact and details</h2><dl class="gp-facts">
					<?php
					foreach ( $rows as $k => $val ) {
						echo '<div><dt>' . esc_html( $k ) . '</dt><dd>' . $val . '</dd></div>'; // phpcs:ignore WordPress.Security.EscapeOutput
					}
					?>
				</dl></div>
				<?php if ( null !== $l['lat'] ) : ?>
					<div class="gp-minimap" id="gp-minimap" data-lat="<?php echo esc_attr( $l['lat'] ); ?>" data-lng="<?php echo esc_attr( $l['lng'] ); ?>" data-name="<?php echo esc_attr( $l['name'] ); ?>"></div>
				<?php endif; ?>
				<div class="gp-card-lg gp-own">
					<h2>Is this your organisation?</h2>
					<?php if ( in_array( $l['source'], array( 'curated', 'wikidata' ), true ) ) : ?>
						<p>OLGE added this listing from <?php echo 'wikidata' === $l['source'] ? 'Wikidata, the free open database' : 'public information'; ?>.</p>
					<?php endif; ?>
					<p>Enter the email address on file and we will send a private link to edit it. If that doesn't work, <a href="<?php echo esc_url( home_url( '/contact/' ) ); ?>">contact us</a>.</p>
					<form id="gp-editlink" novalidate>
						<input type="hidden" name="slug" value="<?php echo esc_attr( $l['slug'] ); ?>">
						<label for="gp-el">Email</label>
						<div class="gp-inline"><input id="gp-el" type="email" name="email" required autocomplete="email"><button class="gp-btn" type="submit">Send link</button></div>
						<p class="gp-status" role="status"></p>
					</form>
				</div>
			</aside>
		</div>
		<?php
		$rel = OLGE_GP_Data::related( $l );
		if ( $rel ) {
			echo '<section class="gp-related"><h2>Related listings</h2><div class="gp-cards">';
			foreach ( $rel as $r ) {
				echo self::card( $r ); // phpcs:ignore WordPress.Security.EscapeOutput
			}
			echo '</div></section>';
		}
		self::contributors();
	}

	/** Same markup as the browser script builds, so the first view works without it. */
	public static function card( array $l ): string {
		$cats  = OLGE_GP_Data::categories_by_id();
		$names = array_slice( array_filter( array_map( fn( $i ) => $cats[ $i ]['name'] ?? '', $l['category_ids'] ) ), 0, 3 );
		return '<article class="gp-card">' . self::logo( $l )
			. '<div class="gp-card-body"><h3><a href="' . esc_url( OLGE_GP_Data::listing_url( $l['slug'] ) ) . '">' . esc_html( $l['name'] ) . '</a></h3>'
			. '<p class="gp-place">' . esc_html( self::place( $l ) ) . '</p>' . self::badges( $l )
			. '<p class="gp-text">' . esc_html( wp_html_excerpt( $l['description'], 130, '…' ) ) . '</p>'
			. '<ul class="gp-chips"><li>' . implode( '</li><li>', array_map( 'esc_html', $names ) ) . '</li></ul></div></article>';
	}

	private static function edit_page(): void {
		$key = isset( $_GET['key'] ) ? sanitize_text_field( wp_unslash( $_GET['key'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
		$l   = $key ? OLGE_GP_Data::call( 'edit_get', array( 'token_hash' => hash( 'sha256', $key ) ) ) : array( 'error' => 'expired' );
		if ( is_wp_error( $l ) || isset( $l['error'] ) ) {
			echo '<div class="gp-card-lg gp-narrow"><h1>This edit link no longer works</h1><p>Links last 24 hours. Open your listing and ask for a new one.</p><p><a class="gp-btn" href="' . esc_url( OLGE_GP_Data::directory_url() ) . '">Find my listing</a></p></div>';
			return;
		}
		OLGE_GP_Data::refresh(); // The email badge may be new.
		self::config();
		echo '<div class="gp-card-lg gp-narrow"><h1>Edit ' . esc_html( $l['name'] ) . '</h1>';
		if ( 'pending' === $l['status'] ) {
			echo '<p>This listing is waiting for review. You can still change it.</p>';
		}
		echo '<form id="gp-edit" class="gp-form" enctype="multipart/form-data" novalidate><input type="hidden" name="key" value="' . esc_attr( $key ) . '">';
		OLGE_GP_Form::fields( $l, 'owner' );
		echo '<p class="gp-status" role="status"></p><button class="gp-btn" type="submit">Save changes</button></form></div>';
	}

	public static function contributors(): void {
		?>
		<div class="gp-foot">
			<button type="button" class="gp-mute" data-gp-open="gp-contributors">Contributors</button>
		</div>
		<dialog id="gp-contributors" class="gp-dialog gp-small" aria-labelledby="gp-contributors-h">
			<button type="button" class="gp-x" data-gp-close aria-label="Close">&times;</button>
			<h2 id="gp-contributors-h">Contributors</h2>
			<p class="gp-role">Developed by</p>
			<ul>
				<li><a href="https://www.linkedin.com/in/yernar-myrzabek-663a70399" target="_blank" rel="noopener">Yernar Myrzabek</a></li>
				<li><a href="https://www.linkedin.com/in/kevinsequeira/" target="_blank" rel="noopener">Kevin Sequeira</a></li>
			</ul>
			<p class="gp-built">Built by OLGE</p>
		</dialog>
		<?php
	}

	// Directory ----------------------------------------------------------------

	public static function directory(): string {
		$d   = OLGE_GP_Data::directory();
		$set = OLGE_GP_Data::settings();
		$o = fn( $list, $all ) => '<option value="">' . esc_html( $all ) . '</option>' . implode( '', array_map( fn( $x ) => '<option>' . esc_html( $x ) . '</option>', $list ) );
		$countries = array_unique( array_column( $d['listings'], 'country' ) );
		sort( $countries );
		do_action( 'litespeed_tag_add', 'olge_gp' );
		ob_start();
		self::config(
			array(
				'listings'      => $d['listings'],
				'categories'    => $d['categories'],
				'sdgs'          => $d['sdgs'],
				'opportunities' => $set['show_opps'] ? $d['opportunities'] : array(),
			)
		);
		?>
		<div class="gp" id="green-pages">
			<div class="gp-tabs" role="tablist" aria-label="Green Pages">
				<button type="button" role="tab" id="gp-tab-directory" aria-controls="gp-directory" aria-selected="true">Directory</button>
				<button type="button" role="tab" id="gp-tab-connections" aria-controls="gp-connections" aria-selected="false" tabindex="-1">Connections</button>
				<?php if ( $set['show_opps'] ) : ?>
				<button type="button" role="tab" id="gp-tab-opportunities" aria-controls="gp-opportunities" aria-selected="false" tabindex="-1">Events and opportunities</button>
				<?php endif; ?>
				<?php if ( $set['show_cases'] ) : ?>
				<button type="button" role="tab" id="gp-tab-cases" aria-controls="gp-cases" aria-selected="false" tabindex="-1">Case studies</button>
				<?php endif; ?>
			</div>

			<section id="gp-directory" role="tabpanel" aria-labelledby="gp-tab-directory">
				<form class="gp-panel" id="gp-filters" role="search" aria-label="Search the directory">
					<div class="gp-searchrow">
						<label class="gp-sr" for="gp-q">Search listings</label>
						<input id="gp-q" type="search" placeholder="Search by name, topic, SDG, country or city" autocomplete="off">
						<button type="button" class="gp-btn gp-line gp-filter-toggle" aria-expanded="false" aria-controls="gp-selects">Filters</button>
						<button type="button" class="gp-btn" data-gp-open="gp-submit">Submit a listing</button>
					</div>
					<div class="gp-selects" id="gp-selects">
						<div><label for="gp-f-category">Category</label><select id="gp-f-category" data-f="category"><option value="">All categories</option>
						<?php
						$groups = array();
						foreach ( $d['categories'] as $c ) {
							$groups[ $c['parent'] ][] = $c;
						}
						foreach ( $groups as $g => $cs ) {
							echo '<optgroup label="' . esc_attr( $g ) . '"><option value="g:' . esc_attr( $g ) . '">All ' . esc_html( $g ) . '</option>';
							foreach ( $cs as $c ) {
								echo '<option value="' . (int) $c['id'] . '">' . esc_html( $c['name'] ) . '</option>';
							}
							echo '</optgroup>';
						}
						?>
						</select></div>
						<div><label for="gp-f-offering">Offering</label><select id="gp-f-offering" data-f="offering"><?php echo $o( OLGE_GP_Data::OFFERINGS, 'All offerings' ); // phpcs:ignore WordPress.Security.EscapeOutput ?></select></div>
						<div><label for="gp-f-type">Organisation type</label><select id="gp-f-type" data-f="type"><?php echo $o( OLGE_GP_Data::ORG_TYPES, 'All types' ); // phpcs:ignore WordPress.Security.EscapeOutput ?></select></div>
						<div><label for="gp-f-sdg">SDG</label><select id="gp-f-sdg" data-f="sdg"><option value="">All SDGs</option>
						<?php
						foreach ( $d['sdgs'] as $s ) {
							echo '<option value="' . (int) $s['id'] . '">' . esc_html( $s['id'] . '. ' . $s['name'] ) . '</option>';
						}
						?>
						</select></div>
						<div><label for="gp-f-region">Region</label><select id="gp-f-region" data-f="region"><?php echo $o( OLGE_GP_Data::REGIONS, 'All regions' ); // phpcs:ignore WordPress.Security.EscapeOutput ?></select></div>
						<div><label for="gp-f-country">Country</label><select id="gp-f-country" data-f="country"><?php echo $o( $countries, 'All countries' ); // phpcs:ignore WordPress.Security.EscapeOutput ?></select></div>
						<div><label for="gp-f-city">City</label><select id="gp-f-city" data-f="city"><option value="">All cities</option></select></div>
						<div><label for="gp-f-seeking">Looking for</label><select id="gp-f-seeking" data-f="seeking"><?php echo $o( OLGE_GP_Data::SEEKING, 'Anything' ); // phpcs:ignore WordPress.Security.EscapeOutput ?></select></div>
					</div>
				</form>
				<div class="gp-bar">
					<p id="gp-count" role="status"><?php echo esc_html( count( $d['listings'] ) . ' listings' ); ?></p>
					<button type="button" class="gp-textbtn" id="gp-clear" hidden>Clear filters</button>
					<div class="gp-view" role="group" aria-label="View"><button type="button" data-view="map" aria-pressed="true">Map</button><button type="button" data-view="list" aria-pressed="false">List</button></div>
				</div>
				<div class="gp-split" id="gp-split" data-view="map">
					<div class="gp-results" id="gp-results">
						<?php
						foreach ( $d['listings'] as $l ) {
							echo self::card( $l ); // phpcs:ignore WordPress.Security.EscapeOutput
						}
						?>
					</div>
					<div class="gp-mapwrap">
						<form id="gp-place" class="gp-placeform"><label class="gp-sr" for="gp-place-q">Go to a place on the map</label><input id="gp-place-q" type="search" placeholder="Go to a place"><button type="submit" class="gp-btn">Go</button><p class="gp-status" role="status"></p></form>
						<div id="gp-map" role="region" aria-label="Map of listings"></div>
					</div>
				</div>
			</section>

			<section id="gp-connections" role="tabpanel" aria-labelledby="gp-tab-connections" hidden></section>
			<?php if ( $set['show_opps'] ) : ?>
			<section id="gp-opportunities" role="tabpanel" aria-labelledby="gp-tab-opportunities" hidden></section>
			<?php endif; ?>
			<?php if ( $set['show_cases'] ) : ?>
			<section id="gp-cases" role="tabpanel" aria-labelledby="gp-tab-cases" hidden></section>
			<?php endif; ?>

			<div class="gp-comparebar" id="gp-comparebar" hidden><span></span><button type="button" class="gp-btn" id="gp-compare-open">Compare</button><button type="button" class="gp-textbtn" id="gp-compare-clear">Clear</button></div>
			<dialog id="gp-compare" class="gp-dialog gp-wide-dialog" aria-labelledby="gp-compare-h"><button type="button" class="gp-x" data-gp-close aria-label="Close">&times;</button><h2 id="gp-compare-h">Compare organisations</h2><div class="gp-tablewrap" tabindex="0"></div></dialog>

			<dialog id="gp-submit" class="gp-dialog" aria-labelledby="gp-submit-h">
				<button type="button" class="gp-x" data-gp-close aria-label="Close">&times;</button>
				<h2 id="gp-submit-h">Submit a listing</h2>
				<p>It's free and needs no account. We review each listing before it appears.</p>
				<form class="gp-form" id="gp-submit-form" enctype="multipart/form-data" novalidate>
					<?php OLGE_GP_Form::fields( array(), 'submit' ); ?>
					<div class="gp-trap" aria-hidden="true"><label>Leave this empty<input name="website_confirm" tabindex="-1" autocomplete="off"></label></div>
					<div class="gp-field" data-field="consent"><label class="gp-tick"><input type="checkbox" name="consent" value="1" required> I may share these details, and I agree that OLGE stores them and publishes them in this directory. I can ask to change or remove them at any time.</label></div>
					<p class="gp-status" role="status"></p>
					<button class="gp-btn" type="submit">Submit listing</button>
				</form>
			</dialog>

			<?php if ( $set['show_opps'] ) : ?>
			<dialog id="gp-opp" class="gp-dialog" aria-labelledby="gp-opp-h">
				<button type="button" class="gp-x" data-gp-close aria-label="Close">&times;</button>
				<h2 id="gp-opp-h">Post an event or opportunity</h2>
				<form class="gp-form" id="gp-opp-form" novalidate>
					<div class="gp-grid">
						<div class="gp-field" data-field="title"><label for="gpo-title">Title <span class="gp-req">(required)</span></label><input id="gpo-title" name="title" maxlength="150" required></div>
						<div class="gp-field" data-field="kind"><label for="gpo-kind">Type <span class="gp-req">(required)</span></label><select id="gpo-kind" name="kind" required><?php echo $o( OLGE_GP_Data::OPP_KINDS, 'Choose a type' ); // phpcs:ignore WordPress.Security.EscapeOutput ?></select></div>
						<div class="gp-field" data-field="organisation"><label for="gpo-org">Organisation</label><input id="gpo-org" name="organisation" maxlength="150"></div>
						<div class="gp-field" data-field="location"><label for="gpo-loc">Location</label><input id="gpo-loc" name="location" maxlength="100" placeholder="City, country or online"></div>
						<div class="gp-field" data-field="starts_on"><label for="gpo-start">Event date</label><input id="gpo-start" type="date" name="starts_on"></div>
						<div class="gp-field" data-field="deadline"><label for="gpo-dead">Deadline to apply</label><input id="gpo-dead" type="date" name="deadline"></div>
						<div class="gp-field" data-field="url"><label for="gpo-url">Link <span class="gp-req">(required)</span></label><input id="gpo-url" name="url" inputmode="url" placeholder="https://" required></div>
						<div class="gp-field" data-field="email"><label for="gpo-email">Your email, not published <span class="gp-req">(required)</span></label><input id="gpo-email" type="email" name="email" autocomplete="email" required></div>
						<div class="gp-field gp-wide" data-field="description"><label for="gpo-desc">Short description</label><textarea id="gpo-desc" name="description" rows="3" maxlength="600"></textarea></div>
					</div>
					<div class="gp-trap" aria-hidden="true"><label>Leave this empty<input name="website_confirm" tabindex="-1" autocomplete="off"></label></div>
					<p class="gp-status" role="status"></p>
					<button class="gp-btn" type="submit">Send for review</button>
				</form>
			</dialog>
			<?php endif; ?>
			<?php self::contributors(); ?>
		</div>
		<?php
		return (string) ob_get_clean();
	}
}
