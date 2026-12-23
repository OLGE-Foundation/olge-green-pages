<?php
defined( 'ABSPATH' ) || exit;

/** Settings, fixed lists and the connection to the database. */
class OLGE_GP_Data {

	const OPTION = 'olge_gp_settings';
	const CACHE  = 'olge_gp_directory';
	const BACKUP = 'olge_gp_directory_backup';

	const ORG_TYPES = array( 'Startup', 'SME', 'Corporation', 'NGO', 'Social Enterprise', 'Consultant', 'Research Institution', 'Government Agency', 'Industry Association', 'Educational Institution' );
	const OFFERINGS = array( 'Product', 'Service', 'Technology', 'Software', 'Consultancy', 'Training', 'Certification', 'Funding', 'Research', 'Platform', 'Marketplace' );
	const REGIONS   = array( 'Africa', 'Asia', 'Central Asia', 'Europe', 'Middle East', 'North America', 'Oceania', 'South America' );
	const SEEKING   = array( 'Clients', 'Partners', 'Investors', 'Pilot Projects', 'Research Collaborations', 'Distributors' );
	const OPP_KINDS = array( 'Event', 'Grant', 'Award', 'Accelerator', 'Call for Proposals', 'Funding Opportunity' );
	const CASE_KINDS = array( 'Report', 'PDF', 'Video', 'Project' );

	public static function settings(): array {
		return wp_parse_args(
			(array) get_option( self::OPTION, array() ),
			array(
				'url'          => '',
				'key'          => '',
				'token'        => '',
				'page_id'      => 0,
				'preview'      => 1,
				'notify'       => get_option( 'admin_email' ),
				'finder'       => 1,
				'finder_limit' => 5,
				'show_opps'    => 0,
				'show_cases'   => 0,
				'band_image'   => '',
			)
		);
	}

	public static function countries(): array {
		static $list = null;
		if ( null === $list ) {
			$list = require OLGE_GP_DIR . 'includes/countries.php';
		}
		return $list;
	}

	/**
	 * Calls the database. Runs only on the server: the secret never reaches a browser.
	 *
	 * @return array|WP_Error
	 */
	public static function call( string $action, array $data = array() ) {
		$s = self::settings();
		if ( ! $s['url'] || ! $s['token'] ) {
			return new WP_Error( 'olge_gp_setup', 'The directory is not connected to its database yet.' );
		}
		$res = wp_remote_post(
			rtrim( $s['url'], '/' ) . '/rest/v1/rpc/gp_api',
			array(
				'timeout' => 15,
				'headers' => array(
					'Content-Type' => 'application/json',
					'apikey'       => $s['key'],
				),
				'body'    => wp_json_encode(
					array(
						'p_token'  => $s['token'],
						'p_action' => $action,
						'p_data'   => (object) $data,
					)
				),
			)
		);
		if ( is_wp_error( $res ) ) {
			return $res;
		}
		$code = wp_remote_retrieve_response_code( $res );
		$body = json_decode( wp_remote_retrieve_body( $res ), true );
		if ( 200 !== $code ) {
			return new WP_Error( 'olge_gp_db', 'Database error ' . $code . ': ' . ( is_array( $body ) ? ( $body['message'] ?? '' ) : '' ) );
		}
		return is_array( $body ) ? $body : array();
	}

	/** Everything visitors can see. Cached, with the last good copy kept in case the database is unreachable. */
	public static function directory(): array {
		$data = get_transient( self::CACHE );
		if ( is_array( $data ) ) {
			return $data;
		}
		$data = self::call( 'directory' );
		if ( is_wp_error( $data ) || ! isset( $data['listings'] ) ) {
			$data = get_option( self::BACKUP );
			$data = is_array( $data ) ? $data : array(
				'listings'      => array(),
				'categories'    => array(),
				'sdgs'          => array(),
				'opportunities' => array(),
			);
			set_transient( self::CACHE, $data, MINUTE_IN_SECONDS );
			return $data;
		}
		set_transient( self::CACHE, $data, 10 * MINUTE_IN_SECONDS );
		update_option( self::BACKUP, $data, false );
		return $data;
	}

	/** Call after any change that visitors should see. */
	public static function refresh(): void {
		delete_transient( self::CACHE );
		do_action( 'litespeed_tag_add', 'olge_gp' );
		do_action( 'litespeed_purge', 'olge_gp' );
		$page = (int) self::settings()['page_id'];
		if ( $page ) {
			do_action( 'litespeed_purge_post', $page );
			clean_post_cache( $page );
		}
	}

	public static function find( string $slug ): ?array {
		foreach ( self::directory()['listings'] as $l ) {
			if ( $l['slug'] === $slug ) {
				return $l;
			}
		}
		return null;
	}

	public static function categories_by_id(): array {
		return array_column( self::directory()['categories'], null, 'id' );
	}

	public static function directory_url(): string {
		$page = (int) self::settings()['page_id'];
		return $page ? (string) get_permalink( $page ) : home_url( '/' );
	}

	public static function listing_url( string $slug ): string {
		return home_url( '/listing/' . $slug . '/' );
	}

	/** Same category counts most, then country, then region. */
	public static function related( array $listing, int $max = 3 ): array {
		$scored = array();
		foreach ( self::directory()['listings'] as $l ) {
			if ( $l['id'] === $listing['id'] ) {
				continue;
			}
			$score = 4 * count( array_intersect( $l['category_ids'], $listing['category_ids'] ) );
			$cats  = self::categories_by_id();
			$group = fn( $x ) => array_unique( array_map( fn( $id ) => $cats[ $id ]['parent'] ?? '', $x['category_ids'] ) );
			$score += 3 * count( array_intersect( $group( $l ), $group( $listing ) ) );
			$score += $l['country'] === $listing['country'] ? 2 : 0;
			$score += $l['region'] && $l['region'] === $listing['region'] ? 1 : 0;
			if ( $score > 2 ) {
				$scored[] = array( $score, $l );
			}
		}
		usort( $scored, fn( $a, $b ) => $b[0] <=> $a[0] ?: strcmp( $a[1]['name'], $b[1]['name'] ) );
		return array_column( array_slice( $scored, 0, $max ), 1 );
	}

	/** Town or country to a map position, through OpenStreetMap's free lookup. Falls back to the country's centre. */
	public static function geocode( string $city, string $country ): array {
		$c = self::countries()[ $country ] ?? null;
		if ( $city ) {
			$key = 'olge_gp_geo_' . md5( strtolower( $city . '|' . $country ) );
			$hit = get_transient( $key );
			if ( is_array( $hit ) ) {
				return $hit;
			}
			$res = wp_remote_get(
				add_query_arg(
					array_map( 'rawurlencode', array( 'q' => $city . ', ' . $country, 'format' => 'json', 'limit' => '1' ) ),
					'https://nominatim.openstreetmap.org/search'
				),
				array( 'timeout' => 6, 'user-agent' => 'OLGE Green Pages (' . home_url() . ')' )
			);
			$j   = is_wp_error( $res ) ? null : json_decode( wp_remote_retrieve_body( $res ), true );
			if ( isset( $j[0]['lat'], $j[0]['lon'] ) ) {
				$hit = array( (float) $j[0]['lat'], (float) $j[0]['lon'] );
				set_transient( $key, $hit, MONTH_IN_SECONDS );
				return $hit;
			}
		}
		return $c ? array( $c[1], $c[2] ) : array( null, null );
	}
}
