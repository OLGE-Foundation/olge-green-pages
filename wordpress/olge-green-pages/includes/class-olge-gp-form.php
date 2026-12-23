<?php
defined( 'ABSPATH' ) || exit;

/** The listing form and its checks, shared by visitors, owners with an edit link, and the admin. */
class OLGE_GP_Form {

	/**
	 * Cleans and checks form input.
	 *
	 * @return array{0:array,1:array} Clean data, and errors by field.
	 */
	public static function clean( array $in, string $mode ): array {
		$in  = wp_unslash( $in );
		$err = array();
		$txt = fn( $k, $max = 200 ) => mb_substr( sanitize_text_field( is_string( $in[ $k ] ?? null ) ? $in[ $k ] : '' ), 0, $max );
		$url = function ( $k ) use ( $in, &$err ) {
			$v = is_string( $in[ $k ] ?? null ) ? trim( $in[ $k ] ) : '';
			if ( '' === $v ) {
				return '';
			}
			if ( ! preg_match( '~^https?://~i', $v ) ) {
				$v = 'https://' . $v;
			}
			$v = esc_url_raw( $v, array( 'http', 'https' ) );
			if ( ! $v || strlen( $v ) > 500 || ! str_contains( (string) wp_parse_url( $v, PHP_URL_HOST ), '.' ) ) {
				$err[ $k ] = 'Enter a full web address, such as https://example.org.';
			}
			return $v;
		};

		$d = array(
			'name'           => $txt( 'name', 150 ),
			'description'    => mb_substr( sanitize_textarea_field( is_string( $in['description'] ?? null ) ? $in['description'] : '' ), 0, 2000 ),
			'org_type'       => $txt( 'org_type' ),
			'offering_type'  => $txt( 'offering_type' ),
			'country'        => $txt( 'country' ),
			'city'           => $txt( 'city', 100 ),
			'website'        => $url( 'website' ),
			'phone'          => $txt( 'phone', 50 ),
			'contact_person' => $txt( 'contact_person', 100 ),
			'linkedin'       => $url( 'linkedin' ),
			'social'         => $url( 'social' ),
			'show_email'     => ! empty( $in['show_email'] ),
		);

		if ( 'owner' !== $mode ) {
			$d['email'] = sanitize_email( $txt( 'email' ) );
			if ( 'submit' === $mode && ! is_email( $d['email'] ) ) {
				$err['email'] = 'Enter a valid email address.';
			}
		}
		foreach ( array( 'name' => 'Enter the organisation\'s name.', 'description' => 'Describe what the organisation does.' ) as $k => $m ) {
			if ( '' === $d[ $k ] ) {
				$err[ $k ] = $m;
			}
		}
		$countries = OLGE_GP_Data::countries();
		if ( ! isset( $countries[ $d['country'] ] ) ) {
			$err['country'] = 'Choose a country.';
		} else {
			$d['region'] = $countries[ $d['country'] ][0];
		}
		$optional = 'admin' === $mode;
		if ( ! in_array( $d['org_type'], OLGE_GP_Data::ORG_TYPES, true ) && ! ( $optional && '' === $d['org_type'] ) ) {
			$err['org_type'] = 'Choose an organisation type.';
		}
		if ( ! in_array( $d['offering_type'], OLGE_GP_Data::OFFERINGS, true ) && ! ( $optional && '' === $d['offering_type'] ) ) {
			$err['offering_type'] = 'Choose what the organisation mainly offers.';
		}

		$known = array_column( OLGE_GP_Data::directory()['categories'], 'id' );
		$cats  = array_merge( array( $in['category'] ?? '' ), (array) ( $in['more_categories'] ?? array() ) );
		$cats  = array_values( array_unique( array_intersect( array_map( 'intval', array_filter( $cats, 'is_scalar' ) ), $known ) ) );
		if ( ! $cats || ! in_array( (int) ( $in['category'] ?? 0 ), $known, true ) ) {
			$err['category'] = 'Choose a category.';
		}
		$d['category_ids'] = array_slice( $cats, 0, 8 );
		$d['sdgs']         = array_values( array_intersect( range( 1, 17 ), array_map( 'intval', (array) ( $in['sdgs'] ?? array() ) ) ) );
		$d['seeking']      = array_values( array_intersect( OLGE_GP_Data::SEEKING, (array) ( $in['seeking'] ?? array() ) ) );

		$d['case_studies'] = array();
		foreach ( array_slice( (array) ( $in['case_title'] ?? array() ), 0, 5, true ) as $i => $title ) {
			$title = mb_substr( sanitize_text_field( (string) $title ), 0, 150 );
			$link  = trim( (string) ( $in['case_url'][ $i ] ?? '' ) );
			if ( '' === $title && '' === $link ) {
				continue;
			}
			$link = esc_url_raw( preg_match( '~^https?://~i', $link ) ? $link : 'https://' . $link, array( 'http', 'https' ) );
			if ( '' === $title || ! str_contains( (string) wp_parse_url( $link, PHP_URL_HOST ), '.' ) ) {
				$err['case_studies'] = 'Give each case study both a title and a link.';
				continue;
			}
			$kind                = (string) ( $in['case_kind'][ $i ] ?? '' );
			$d['case_studies'][] = array(
				'title' => $title,
				'url'   => $link,
				'kind'  => in_array( $kind, OLGE_GP_Data::CASE_KINDS, true ) ? $kind : 'Project',
			);
		}

		if ( 'submit' === $mode && empty( $in['consent'] ) ) {
			$err['consent'] = 'Tick the box so that we can publish these details.';
		}
		return array( $d, $err );
	}

	/** Saves an uploaded logo. Returns its address, '' when none was sent, or an error. */
	public static function logo( ?array $file ) {
		if ( ! $file || UPLOAD_ERR_NO_FILE === (int) $file['error'] ) {
			return '';
		}
		$types = array(
			'jpg|jpeg' => 'image/jpeg',
			'png'      => 'image/png',
			'webp'     => 'image/webp',
		);
		$info  = UPLOAD_ERR_OK === (int) $file['error'] ? @getimagesize( $file['tmp_name'] ) : false; // phpcs:ignore WordPress.PHP.NoSilencedErrors
		if ( ! $info || $file['size'] > MB_IN_BYTES || ! in_array( $info['mime'], $types, true ) || $info[0] > 4000 || $info[1] > 4000 ) {
			return new WP_Error( 'logo', 'The logo must be a JPG, PNG or WebP image under 1 MB.' );
		}
		require_once ABSPATH . 'wp-admin/includes/file.php';
		$dir = fn( $d ) => array_merge( $d, array( 'path' => $d['basedir'] . '/green-pages', 'url' => $d['baseurl'] . '/green-pages', 'subdir' => '/green-pages' ) );
		add_filter( 'upload_dir', $dir );
		$file['name'] = wp_generate_password( 20, false ) . '.' . array( 'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp' )[ $info['mime'] ];
		$up           = wp_handle_upload( $file, array( 'test_form' => false, 'mimes' => $types ) );
		remove_filter( 'upload_dir', $dir );
		return isset( $up['url'] ) ? $up['url'] : new WP_Error( 'logo', 'The logo could not be saved. Try another image.' );
	}

	private static function options( array $opts, $selected, string $empty = '' ): string {
		$h = '' !== $empty ? '<option value="">' . esc_html( $empty ) . '</option>' : '';
		foreach ( $opts as $o ) {
			$h .= '<option' . selected( $selected, $o, false ) . '>' . esc_html( $o ) . '</option>';
		}
		return $h;
	}

	public static function category_options( int $selected = 0 ): string {
		$groups = array();
		foreach ( OLGE_GP_Data::directory()['categories'] as $c ) {
			$groups[ $c['parent'] ][] = $c;
		}
		$h = '';
		foreach ( $groups as $g => $cs ) {
			$h .= '<optgroup label="' . esc_attr( $g ) . '">';
			foreach ( $cs as $c ) {
				$h .= '<option value="' . (int) $c['id'] . '"' . selected( $selected, $c['id'], false ) . '>' . esc_html( $c['name'] ) . '</option>';
			}
			$h .= '</optgroup>';
		}
		return $h;
	}

	/** The fields. $v holds current values when editing. */
	public static function fields( array $v, string $mode ): void {
		$id    = fn( $k ) => 'gpf-' . $k;
		$val   = fn( $k ) => esc_attr( (string) ( $v[ $k ] ?? '' ) );
		$cats  = array_map( 'intval', $v['category_ids'] ?? array() );
		$first = $cats[0] ?? 0;
		$input = function ( $k, $label, $req = false, $type = 'text', $extra = '' ) use ( $id, $val ) {
			printf(
				'<div class="gp-field" data-field="%1$s"><label for="%2$s">%3$s%4$s</label><input id="%2$s" name="%1$s" type="%5$s" value="%6$s"%7$s %8$s></div>',
				esc_attr( $k ), esc_attr( $id( $k ) ), esc_html( $label ),
				$req ? ' <span class="gp-req">(required)</span>' : '', esc_attr( $type ), $val( $k ), // phpcs:ignore WordPress.Security.EscapeOutput
				$req ? ' required' : '', $extra // phpcs:ignore WordPress.Security.EscapeOutput
			);
		};
		$select = function ( $k, $label, $opts, $req ) use ( $id ) {
			printf(
				'<div class="gp-field" data-field="%1$s"><label for="%2$s">%3$s%4$s</label><select id="%2$s" name="%1$s"%5$s>%6$s</select></div>',
				esc_attr( $k ), esc_attr( $id( $k ) ), esc_html( $label ),
				$req ? ' <span class="gp-req">(required)</span>' : '', $req ? ' required' : '', $opts // phpcs:ignore WordPress.Security.EscapeOutput
			);
		};
		$checks = function ( $k, $label, $opts, $on ) {
			echo '<fieldset class="gp-field gp-wide gp-checks" data-field="' . esc_attr( $k ) . '"><legend>' . esc_html( $label ) . '</legend><div>';
			foreach ( $opts as $value => $text ) {
				echo '<label><input type="checkbox" name="' . esc_attr( $k ) . '[]" value="' . esc_attr( $value ) . '"' . checked( in_array( (string) $value, array_map( 'strval', $on ), true ), true, false ) . '> ' . esc_html( $text ) . '</label>';
			}
			echo '</div></fieldset>';
		};
		$must = 'admin' !== $mode;

		echo '<div class="gp-grid">';
		$input( 'name', 'Organisation name', true, 'text', 'maxlength="150" autocomplete="organization"' );
		if ( 'owner' !== $mode ) {
			$input( 'email', 'Email', $must, 'email', 'autocomplete="email"' );
		}
		$select( 'country', 'Country', self::options( array_keys( OLGE_GP_Data::countries() ), $v['country'] ?? '', 'Choose a country' ), true );
		$input( 'city', 'City', false, 'text', 'maxlength="100"' );
		$select( 'org_type', 'Organisation type', self::options( OLGE_GP_Data::ORG_TYPES, $v['org_type'] ?? '', 'Choose a type' ), $must );
		$select( 'offering_type', 'Main offering', self::options( OLGE_GP_Data::OFFERINGS, $v['offering_type'] ?? '', 'Choose an offering' ), $must );
		$select( 'category', 'Main category', '<option value="">Choose a category</option>' . self::category_options( $first ), true );
		$input( 'website', 'Website', false, 'text', 'inputmode="url" placeholder="https://" autocomplete="url"' );
		echo '<div class="gp-field gp-wide" data-field="description"><label for="gpf-description">What the organisation does <span class="gp-req">(required)</span></label><textarea id="gpf-description" name="description" rows="4" maxlength="2000" required>' . esc_textarea( $v['description'] ?? '' ) . '</textarea></div>';
		echo '</div>';

		echo '<details class="gp-more"' . ( 'submit' === $mode ? '' : ' open' ) . '><summary>Add more details (optional)</summary><div class="gp-grid">';
		$select_more = '<option value="">None</option>';
		for ( $i = 0; $i < 3; $i++ ) {
			printf( '<div class="gp-field"><label for="gpf-more%1$d">Extra category %2$d</label><select id="gpf-more%1$d" name="more_categories[]">%3$s</select></div>', $i, $i + 1, $select_more . self::category_options( $cats[ $i + 1 ] ?? 0 ) ); // phpcs:ignore WordPress.Security.EscapeOutput
		}
		echo '<div class="gp-field" data-field="logo"><label for="gpf-logo">Logo (JPG, PNG or WebP, under 1 MB)</label><input id="gpf-logo" name="logo" type="file" accept="image/jpeg,image/png,image/webp"></div>';
		$input( 'linkedin', 'LinkedIn page', false, 'text', 'inputmode="url"' );
		$input( 'social', 'Other social media link', false, 'text', 'inputmode="url"' );
		$input( 'contact_person', 'Contact person', false, 'text', 'maxlength="100"' );
		$input( 'phone', 'Phone', false, 'tel', 'maxlength="50"' );
		$sdg = array();
		foreach ( OLGE_GP_Data::directory()['sdgs'] as $s ) {
			$sdg[ $s['id'] ] = $s['id'] . '. ' . $s['name'];
		}
		$checks( 'sdgs', 'Sustainable Development Goals', $sdg, $v['sdgs'] ?? array() );
		$checks( 'seeking', 'Looking for', array_combine( OLGE_GP_Data::SEEKING, OLGE_GP_Data::SEEKING ), $v['seeking'] ?? array() );
		echo '<fieldset class="gp-field gp-wide gp-cases" data-field="case_studies"><legend>Case studies (links to reports, PDFs, videos or projects)</legend>';
		for ( $i = 0; $i < 3; $i++ ) {
			$c = $v['case_studies'][ $i ] ?? array();
			printf(
				'<div class="gp-case"><input name="case_title[]" aria-label="Case study %1$d title" placeholder="Title" value="%2$s"><input name="case_url[]" aria-label="Case study %1$d link" placeholder="https://" value="%3$s"><select name="case_kind[]" aria-label="Case study %1$d type">%4$s</select></div>',
				$i + 1, esc_attr( $c['title'] ?? '' ), esc_attr( $c['url'] ?? '' ), self::options( OLGE_GP_Data::CASE_KINDS, $c['kind'] ?? 'Report' ) // phpcs:ignore WordPress.Security.EscapeOutput
			);
		}
		echo '</fieldset></div></details>';
		echo '<label class="gp-tick"><input type="checkbox" name="show_email" value="1"' . checked( ! empty( $v['show_email'] ), true, false ) . '> Show the email address on the public listing</label>';
	}
}
