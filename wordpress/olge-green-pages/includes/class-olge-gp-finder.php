<?php
defined( 'ABSPATH' ) || exit;

/**
 * Looks for new organisations once a day in Wikidata, a free database whose content is in the public domain (CC0).
 * Each day covers one topic. A second, twice-daily job makes a small database request so that
 * Supabase's free plan always sees activity and doesn't pause the project.
 */
class OLGE_GP_Finder {

	const DAILY = 'olge_gp_daily_finder';
	const PING  = 'olge_gp_keep_awake';

	/** Wikidata industry or field name => [category in the directory, main offering]. */
	const TOPICS = array(
		'renewable energy'       => array( 'Renewable Energy', 'Service' ),
		'solar energy'           => array( 'Solar', 'Product' ),
		'wind power'             => array( 'Wind', 'Service' ),
		'wind power industry'    => array( 'Wind', 'Service' ),
		'photovoltaics'          => array( 'Solar', 'Product' ),
		'recycling'              => array( 'Recycling', 'Service' ),
		'waste management'       => array( 'Waste Management', 'Service' ),
		'geothermal energy'      => array( 'Geothermal', 'Service' ),
		'hydropower'             => array( 'Hydro', 'Service' ),
		'biogas'                 => array( 'Bioenergy', 'Product' ),
		'energy storage'         => array( 'Energy Storage', 'Technology' ),
		'electric vehicle'       => array( 'Electric Mobility', 'Product' ),
		'electric vehicle industry' => array( 'Electric Mobility', 'Product' ),
		'bicycle-sharing system' => array( 'Micromobility', 'Service' ),
		'organic farming'        => array( 'Sustainable Farming', 'Product' ),
		'agricultural technology' => array( 'AgriTech', 'Technology' ),
		'water treatment'        => array( 'Wastewater Treatment', 'Service' ),
		'nature conservation'    => array( 'Biodiversity Conservation', 'Service' ),
		'environmental protection' => array( 'Ecosystem Protection', 'Service' ),
		'reforestation'          => array( 'Reforestation', 'Service' ),
		'marine conservation'    => array( 'Ocean Conservation', 'Service' ),
		'sustainable architecture' => array( 'Green Buildings', 'Consultancy' ),
		'circular economy'       => array( 'Circular Economy', 'Service' ),
		'climate change'         => array( 'Climate Change', 'Research' ),
		'climate change mitigation' => array( 'Decarbonization', 'Service' ),
		'sustainability'         => array( 'Sustainability Strategy', 'Consultancy' ),
		'sustainable development' => array( 'Sustainability Education', 'Research' ),
		'impact investing'       => array( 'Impact Investing', 'Funding' ),
		'ecotourism'             => array( 'Ecotourism', 'Service' ),
	);

	const SDGS = array(
		'Renewable Energy' => array( 7, 13 ), 'Solar' => array( 7, 13 ), 'Wind' => array( 7, 13 ), 'Geothermal' => array( 7 ), 'Hydro' => array( 7 ), 'Bioenergy' => array( 7 ), 'Energy Storage' => array( 7 ),
		'Recycling' => array( 12 ), 'Waste Management' => array( 11, 12 ), 'Circular Economy' => array( 12 ), 'Electric Mobility' => array( 11 ), 'Micromobility' => array( 11 ),
		'Sustainable Farming' => array( 2 ), 'AgriTech' => array( 2 ), 'Wastewater Treatment' => array( 6 ), 'Biodiversity Conservation' => array( 15 ), 'Ecosystem Protection' => array( 15 ),
		'Reforestation' => array( 15 ), 'Ocean Conservation' => array( 14 ), 'Green Buildings' => array( 11 ), 'Climate Change' => array( 13 ), 'Decarbonization' => array( 13 ),
		'Sustainability Strategy' => array( 12 ), 'Sustainability Education' => array( 4 ), 'Impact Investing' => array( 8 ), 'Ecotourism' => array( 8 ),
	);

	public static function init(): void {
		add_action( self::DAILY, array( __CLASS__, 'run' ) );
		add_action( self::PING, array( __CLASS__, 'ping' ) );
	}

	public static function schedule(): void {
		if ( ! wp_next_scheduled( self::DAILY ) ) {
			wp_schedule_event( strtotime( 'tomorrow 01:30 UTC' ), 'daily', self::DAILY );
		}
		if ( ! wp_next_scheduled( self::PING ) ) {
			wp_schedule_event( time() + HOUR_IN_SECONDS, 'twicedaily', self::PING );
		}
	}

	public static function ping(): void {
		$r = OLGE_GP_Data::call( 'ping' );
		update_option( 'olge_gp_last_ping', array( time(), is_wp_error( $r ) ? $r->get_error_message() : 'ok' ), false );
	}

	public static function query( string $topic ): string {
		return 'SELECT DISTINCT ?o ?name ?desc ?w ?country ?city ?coord ?kind WHERE {
  ?topic rdfs:label "' . $topic . '"@en .
  { ?o wdt:P452 ?topic } UNION { ?o wdt:P101 ?topic }
  ?o wdt:P856 ?w ; wdt:P17 ?c ; rdfs:label ?name . FILTER(LANG(?name) = "en")
  ?c rdfs:label ?country . FILTER(LANG(?country) = "en")
  FILTER NOT EXISTS { ?o wdt:P576 ?ended } FILTER NOT EXISTS { ?o wdt:P31 wd:Q5 }
  OPTIONAL { ?o schema:description ?desc . FILTER(LANG(?desc) = "en") }
  OPTIONAL { ?o wdt:P159 ?hq . ?hq rdfs:label ?city . FILTER(LANG(?city) = "en") OPTIONAL { ?hq wdt:P625 ?coord } }
  OPTIONAL { ?o wdt:P31/rdfs:label ?kind . FILTER(LANG(?kind) = "en") }
} ORDER BY ?o LIMIT 600';
	}

	private static function org_type( string $kind, string $offering ): string {
		$map = array(
			'/nonprofit|non-profit|non-governmental|charit|foundation/i' => 'NGO',
			'/research/i'                          => 'Research Institution',
			'/universit|college|school/i'          => 'Educational Institution',
			'/government|agency|ministry/i'        => 'Government Agency',
			'/association|federation|trade/i'      => 'Industry Association',
			'/startup/i'                           => 'Startup',
			'/social enterprise|cooperative/i'     => 'Social Enterprise',
			'/business|enterprise|company|corporation/i' => 'Corporation',
		);
		foreach ( $map as $re => $type ) {
			if ( preg_match( $re, $kind ) ) {
				return $type;
			}
		}
		return '';
	}

	/** @return array|WP_Error What was found and added. */
	public static function run( $force_topic = null ) {
		$s = OLGE_GP_Data::settings();
		if ( ! $s['finder'] && ! $force_topic ) {
			return array( 'added' => 0, 'note' => 'off' );
		}
		$topics = array_keys( self::TOPICS );
		$topic  = isset( self::TOPICS[ $force_topic ] ) ? $force_topic : $topics[ intdiv( time(), DAY_IN_SECONDS ) % count( $topics ) ];
		$known  = OLGE_GP_Data::call( 'finder_known' );
		if ( is_wp_error( $known ) ) {
			return $known;
		}
		$log = fn( $seen, $items, $note = '' ) => OLGE_GP_Data::call( 'finder_add', array( 'topic' => $topic, 'seen' => $seen, 'items' => $items, 'note' => $note ) );
		$res = wp_remote_post(
			'https://query.wikidata.org/sparql',
			array(
				'timeout'    => 45,
				'user-agent' => 'OLGE Green Pages/' . OLGE_GP_VERSION . ' (' . home_url() . ')',
				'headers'    => array( 'Accept' => 'application/sparql-results+json' ),
				'body'       => array( 'query' => self::query( $topic ) ),
			)
		);
		$rows = is_wp_error( $res ) ? null : json_decode( wp_remote_retrieve_body( $res ), true );
		if ( ! isset( $rows['results']['bindings'] ) ) {
			return $log( 0, array(), 'Wikidata did not answer. The next run will try again.' );
		}

		list( $cat_name, $offering ) = self::TOPICS[ $topic ];
		$cat_ids   = array_column( $known['categories'], 'id', 'name' );
		$countries = OLGE_GP_Data::countries();
		$alias     = array( "People's Republic of China" => 'China', 'Kingdom of the Netherlands' => 'Netherlands', 'Türkiye' => 'Turkey', 'The Gambia' => 'Gambia', 'Republic of Ireland' => 'Ireland' );
		$have      = array_flip( $known['domains'] ) + array_flip( $known['refs'] );
		$pool      = array();
		foreach ( $rows['results']['bindings'] as $b ) {
			$g       = fn( $k ) => trim( (string) ( $b[ $k ]['value'] ?? '' ) );
			$ref     = basename( $g( 'o' ) );
			$host    = preg_replace( '~^www\.~', '', strtolower( (string) wp_parse_url( $g( 'w' ), PHP_URL_HOST ) ) );
			$country = $alias[ $g( 'country' ) ] ?? $g( 'country' );
			if ( ! $host || isset( $have[ $host ] ) || isset( $have[ $ref ] ) || isset( $pool[ $ref ] ) || ! isset( $countries[ $country ] ) || strlen( $g( 'desc' ) ) < 35 ) {
				continue;
			}
			$at           = preg_match( '~Point\((-?[\d.]+) (-?[\d.]+)\)~', $g( 'coord' ), $m ) ? array( (float) $m[2], (float) $m[1] ) : array( $countries[ $country ][1], $countries[ $country ][2] );
			$place        = implode( ', ', array_unique( array_filter( array( $g( 'city' ), $country ) ) ) );
			$pool[ $ref ] = array(
				'name'          => $g( 'name' ),
				'description'   => ucfirst( rtrim( $g( 'desc' ), '.' ) ) . '. Based in ' . $place . '.',
				'org_type'      => self::org_type( $g( 'kind' ), $offering ),
				'offering_type' => $offering,
				'country'       => $country,
				'region'        => $countries[ $country ][0],
				'city'          => $g( 'city' ),
				'lat'           => $at[0],
				'lng'           => $at[1],
				'website'       => esc_url_raw( $g( 'w' ), array( 'http', 'https' ) ),
				'category_ids'  => array_filter( array( $cat_ids[ $cat_name ] ?? null ) ),
				'sdgs'          => self::SDGS[ $cat_name ] ?? array(),
				'status'        => 'approved',
				'source'        => 'wikidata',
				'source_ref'    => $ref,
			);
		}

		// Spread the day's picks over regions, then keep only organisations whose website answers.
		$by_region = array();
		foreach ( $pool as $p ) {
			$by_region[ $p['region'] ][] = $p;
		}
		ksort( $by_region );
		$queue = array();
		while ( $by_region ) {
			foreach ( array_keys( $by_region ) as $r ) {
				$queue[] = array_shift( $by_region[ $r ] );
				if ( ! $by_region[ $r ] ) {
					unset( $by_region[ $r ] );
				}
			}
		}
		$add   = array();
		$tries = 0;
		$limit = max( 1, min( 20, (int) $s['finder_limit'] ) );
		foreach ( $queue as $p ) {
			if ( count( $add ) >= $limit || $tries >= $limit * 3 ) {
				break;
			}
			++$tries;
			$site = wp_safe_remote_get( $p['website'], array( 'timeout' => 8, 'redirection' => 4, 'limit_response_size' => 200000, 'user-agent' => 'OLGE Green Pages/' . OLGE_GP_VERSION . ' (' . home_url() . ')' ) );
			$code = is_wp_error( $site ) ? 0 : (int) wp_remote_retrieve_response_code( $site );
			$html = is_wp_error( $site ) ? '' : wp_remote_retrieve_body( $site );
			if ( 200 === $code && strlen( $html ) > 500 && ! preg_match( '~domain (is )?for sale|buy this domain|parked free|domain has expired~i', $html ) ) {
				$add[] = $p;
			}
		}
		$out = $log( count( $pool ), $add, $add ? '' : 'Nothing new for this topic today.' );
		if ( ! is_wp_error( $out ) && ! empty( $out['added'] ) ) {
			OLGE_GP_Data::refresh();
		}
		return is_wp_error( $out ) ? $out : $out + array( 'topic' => $topic, 'seen' => count( $pool ), 'names' => array_column( $add, 'name' ) );
	}
}
