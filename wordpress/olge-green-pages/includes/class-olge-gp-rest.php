<?php
defined( 'ABSPATH' ) || exit;

/** What the page's script can send: listings, edits, searches, opportunities. */
class OLGE_GP_Rest {

	public static function init(): void {
		add_action(
			'rest_api_init',
			function () {
				foreach ( array( 'submit', 'edit-link', 'edit', 'search', 'opportunity' ) as $r ) {
					register_rest_route(
						'olge-gp/v1',
						'/' . $r,
						array(
							'methods'             => 'POST',
							'callback'            => array( __CLASS__, str_replace( '-', '_', $r ) ),
							'permission_callback' => '__return_true', // Public forms. Each one checks its own input.
						)
					);
				}
			}
		);
	}

	private static function reply( array $data, int $code = 200 ): WP_REST_Response {
		$r = new WP_REST_Response( $data, $code );
		$r->header( 'Cache-Control', 'no-store' );
		return $r;
	}

	/** True once an address has sent more than $max in an hour. Only a hash of the address is kept. */
	private static function too_many( string $what, int $max ): bool {
		$key = 'olge_gp_rl_' . $what . '_' . substr( wp_hash( (string) ( $_SERVER['REMOTE_ADDR'] ?? '' ) ), 0, 16 ); // phpcs:ignore
		$n   = (int) get_transient( $key ) + 1;
		set_transient( $key, $n, HOUR_IN_SECONDS );
		return $n > $max;
	}

	private static function busy(): WP_REST_Response {
		return self::reply( array( 'message' => 'Too many tries. Please wait an hour and try again.' ), 429 );
	}

	private static function down( WP_Error $e ): WP_REST_Response {
		error_log( 'OLGE Green Pages: ' . $e->get_error_message() ); // phpcs:ignore WordPress.PHP.DevelopmentFunctions
		return self::reply( array( 'message' => 'We could not save this just now. Nothing was lost on this page, so please try again in a minute.' ), 503 );
	}

	private static function notify( string $subject, string $body ): void {
		$to = OLGE_GP_Data::settings()['notify'];
		if ( is_email( $to ) ) {
			wp_mail( $to, $subject, $body );
		}
	}

	private static function send_edit_link( string $slug, string $email, bool $new ): bool {
		$key = bin2hex( random_bytes( 32 ) );
		$r   = OLGE_GP_Data::call( 'edit_request', array( 'slug' => $slug, 'email' => $email, 'token_hash' => hash( 'sha256', $key ) ) );
		if ( is_wp_error( $r ) || empty( $r['match'] ) ) {
			return false;
		}
		$link = add_query_arg( 'key', $key, home_url( '/listing-edit/' ) );
		$body = ( $new ? "Thank you for submitting {$r['name']} to OLGE Green Pages. We will review it soon.\n\nOpen this link to confirm your email address. You can also use it to change the listing:" : "Use this link to edit {$r['name']} on OLGE Green Pages:" )
			. "\n\n$link\n\nThe link works for 24 hours. If you didn't ask for it, you can ignore this email.\n\nOLGE Foundation\n" . home_url();
		return wp_mail( $r['email'], ( $new ? 'Confirm your Green Pages listing: ' : 'Edit your Green Pages listing: ' ) . $r['name'], $body );
	}

	public static function submit( WP_REST_Request $q ): WP_REST_Response {
		$in = $q->get_body_params();
		if ( ! empty( $in['website_confirm'] ) ) {
			return self::reply( array( 'ok' => true ) ); // Only bots fill this in.
		}
		if ( self::too_many( 'submit', 10 ) ) {
			return self::busy();
		}
		list( $d, $err ) = OLGE_GP_Form::clean( wp_slash( $in ), 'submit' );
		$logo            = $err ? '' : OLGE_GP_Form::logo( $q->get_file_params()['logo'] ?? null );
		if ( is_wp_error( $logo ) ) {
			$err['logo'] = $logo->get_error_message();
		}
		if ( $err ) {
			return self::reply( array( 'errors' => $err ), 422 );
		}
		if ( $logo ) {
			$d['logo_url'] = $logo;
		}
		list( $d['lat'], $d['lng'] ) = OLGE_GP_Data::geocode( $d['city'], $d['country'] );
		$d['consent']                = true;
		$r                           = OLGE_GP_Data::call( 'submit', $d );
		if ( is_wp_error( $r ) ) {
			return self::down( $r );
		}
		if ( ! empty( $r['duplicate'] ) ) {
			return self::reply( array( 'duplicate' => true, 'url' => $r['slug'] ? OLGE_GP_Data::listing_url( $r['slug'] ) : null ), 409 );
		}
		$mailed = self::send_edit_link( $r['slug'], $d['email'], true );
		self::notify( 'New Green Pages submission: ' . $d['name'], "{$d['name']}\n{$d['city']}, {$d['country']}\n{$d['website']}\n\n{$d['description']}\n\nReview it: " . admin_url( 'admin.php?page=olge-green-pages&status=pending' ) );
		return self::reply( array( 'ok' => true, 'mailed' => $mailed ) );
	}

	public static function edit_link( WP_REST_Request $q ): WP_REST_Response {
		$email = sanitize_email( (string) $q['email'] );
		$slug  = sanitize_title( (string) $q['slug'] );
		if ( ! is_email( $email ) ) {
			return self::reply( array( 'message' => 'Enter a valid email address.' ), 422 );
		}
		if ( self::too_many( 'link', 6 ) ) {
			return self::busy();
		}
		self::send_edit_link( $slug, $email, false );
		// The same answer either way, so nobody can test which address a listing uses.
		return self::reply( array( 'ok' => true, 'message' => 'If that is the address on file, a link is on its way. Check your spam folder too.' ) );
	}

	public static function edit( WP_REST_Request $q ): WP_REST_Response {
		if ( self::too_many( 'edit', 40 ) ) {
			return self::busy();
		}
		$in              = $q->get_body_params();
		list( $d, $err ) = OLGE_GP_Form::clean( wp_slash( $in ), 'owner' );
		$hash            = hash( 'sha256', (string) ( $in['key'] ?? '' ) );
		$old             = OLGE_GP_Data::call( 'edit_get', array( 'token_hash' => $hash ) );
		if ( is_wp_error( $old ) ) {
			return self::down( $old );
		}
		if ( isset( $old['error'] ) ) {
			return self::reply( array( 'message' => 'This edit link has expired. Open your listing and ask for a new one.' ), 403 );
		}
		$logo = $err ? '' : OLGE_GP_Form::logo( $q->get_file_params()['logo'] ?? null );
		if ( is_wp_error( $logo ) ) {
			$err['logo'] = $logo->get_error_message();
		}
		if ( $err ) {
			return self::reply( array( 'errors' => $err ), 422 );
		}
		if ( $logo ) {
			$d['logo_url'] = $logo;
		}
		if ( $d['city'] !== (string) $old['city'] || $d['country'] !== $old['country'] ) {
			list( $d['lat'], $d['lng'] ) = OLGE_GP_Data::geocode( $d['city'], $d['country'] );
		}
		$r = OLGE_GP_Data::call( 'edit_save', array( 'token_hash' => $hash, 'data' => $d ) );
		if ( is_wp_error( $r ) ) {
			return str_contains( $r->get_error_message(), 'listings_domain_live' )
				? self::reply( array( 'errors' => array( 'website' => 'Another listing already uses this website.' ) ), 422 )
				: self::down( $r );
		}
		OLGE_GP_Data::refresh();
		self::notify( 'Green Pages listing edited by its owner: ' . $r['name'], 'Check the changes: ' . admin_url( 'admin.php?page=olge-green-pages&edit=' . (int) $r['id'] ) );
		return self::reply( array( 'ok' => true, 'url' => 'approved' === $r['status'] ? OLGE_GP_Data::listing_url( $r['slug'] ) : null ) );
	}

	public static function search( WP_REST_Request $q ): WP_REST_Response {
		$text = trim( mb_substr( sanitize_text_field( (string) $q['q'] ), 0, 120 ) );
		if ( mb_strlen( $text ) >= 3 && ! str_contains( $text, '@' ) && ! self::too_many( 'search', 60 ) ) {
			OLGE_GP_Data::call( 'log_search', array( 'query' => $text, 'results' => max( 0, (int) $q['n'] ) ) );
		}
		return self::reply( array( 'ok' => true ) );
	}

	public static function opportunity( WP_REST_Request $q ): WP_REST_Response {
		if ( ! OLGE_GP_Data::settings()['show_opps'] ) {
			return new WP_REST_Response( array( 'message' => 'Posting is not open at the moment.' ), 404 );
		}
		$in = $q->get_body_params();
		if ( ! empty( $in['website_confirm'] ) ) {
			return self::reply( array( 'ok' => true ) );
		}
		if ( self::too_many( 'opp', 10 ) ) {
			return self::busy();
		}
		$t   = fn( $k, $max ) => mb_substr( sanitize_text_field( (string) ( $in[ $k ] ?? '' ) ), 0, $max );
		$url = trim( (string) ( $in['url'] ?? '' ) );
		$d   = array(
			'title'        => $t( 'title', 150 ),
			'kind'         => $t( 'kind', 50 ),
			'organisation' => $t( 'organisation', 150 ),
			'location'     => $t( 'location', 100 ),
			'description'  => mb_substr( sanitize_textarea_field( (string) ( $in['description'] ?? '' ) ), 0, 600 ),
			'url'          => esc_url_raw( preg_match( '~^https?://~i', $url ) ? $url : 'https://' . $url, array( 'http', 'https' ) ),
			'email'        => sanitize_email( (string) ( $in['email'] ?? '' ) ),
		);
		$err = array();
		if ( ! $d['title'] ) {
			$err['title'] = 'Enter a title.';
		}
		if ( ! in_array( $d['kind'], OLGE_GP_Data::OPP_KINDS, true ) ) {
			$err['kind'] = 'Choose a type.';
		}
		if ( ! str_contains( (string) wp_parse_url( $d['url'], PHP_URL_HOST ), '.' ) ) {
			$err['url'] = 'Enter a full web address.';
		}
		if ( ! is_email( $d['email'] ) ) {
			$err['email'] = 'Enter a valid email address.';
		}
		foreach ( array( 'starts_on', 'deadline' ) as $k ) {
			$v     = (string) ( $in[ $k ] ?? '' );
			$date  = DateTime::createFromFormat( '!Y-m-d', $v );
			$d[$k] = $date && $date->format( 'Y-m-d' ) === $v ? $v : '';
			if ( '' !== $v && ( ! $d[ $k ] || $v < gmdate( 'Y-m-d' ) ) ) {
				$err[ $k ] = 'Choose a date from today onwards.';
			}
		}
		if ( $err ) {
			return self::reply( array( 'errors' => $err ), 422 );
		}
		$r = OLGE_GP_Data::call( 'opp_submit', $d );
		if ( is_wp_error( $r ) ) {
			return self::down( $r );
		}
		self::notify( 'New Green Pages opportunity: ' . $d['title'], "{$d['kind']}: {$d['title']}\n{$d['url']}\n\nReview it: " . admin_url( 'admin.php?page=olge-gp-opportunities' ) );
		return self::reply( array( 'ok' => true ) );
	}
}
